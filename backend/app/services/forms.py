import json
import re
from copy import deepcopy
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.models import Form, FormEvent, FormField, FormResponse
from app.utils.ids import generate_field_id

DEFAULT_SETTINGS: dict[str, Any] = {
    "multiStep": False,
    "showProgressBar": True,
    "showQuestionNumbers": False,
    "allowMultipleSubmissions": True,
    "thankYouMessage": "Thank you for your submission!",
    "closedMessage": "This form is no longer accepting responses.",
}

DEFAULT_THEME: dict[str, Any] = {
    "primaryColor": "#0a0a0a",
    "backgroundColor": "#ffffff",
    "font": "Inter",
}


def read_settings(form: Form) -> dict[str, Any]:
    data = form.settings_json if isinstance(form.settings_json, dict) else {}
    return {**DEFAULT_SETTINGS, **data}


def read_theme(form: Form) -> dict[str, Any]:
    data = form.theme_json if isinstance(form.theme_json, dict) else {}
    return {**DEFAULT_THEME, **data}


def field_to_dict(row: FormField) -> dict[str, Any]:
    return {
        "id": row.id,
        "type": row.type,
        "label": row.label,
        "description": row.description or "",
        "placeholder": row.placeholder or "",
        "required": bool(row.required),
        "position": row.position,
        "step": row.step,
        "config": row.config_json or {},
        "validation": row.validation_json or {},
        "logic": row.logic_json or [],
    }


def load_form_for_owner(db: Session, form_id: str, user_id: str) -> Form:
    form = (
        db.query(Form)
        .filter(Form.id == form_id, Form.user_id == user_id)
        .first()
    )
    if not form:
        raise AppError("Form not found", 404)
    return form


def load_form_fields(db: Session, form_id: str) -> list[dict[str, Any]]:
    rows = (
        db.query(FormField)
        .filter(FormField.form_id == form_id)
        .order_by(FormField.step, FormField.position)
        .all()
    )
    return [field_to_dict(r) for r in rows]


def load_form_by_slug(db: Session, slug: str) -> Form | None:
    return db.query(Form).filter(Form.slug == slug).first()


def resolve_public_form(db: Session, slug: str, unlocked: bool = False) -> dict[str, Any]:
    """`unlocked` means the visitor has already given this form's password."""
    form = load_form_by_slug(db, slug)
    if not form or form.status != "published":
        return {"state": "not_found"}

    settings = read_settings(form)

    if form.expires_at and form.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        return {"state": "expired", "closedMessage": settings.get("closedMessage")}

    if form.response_limit and form.response_limit > 0:
        count = (
            db.query(func.count(FormResponse.id))
            .filter(FormResponse.form_id == form.id)
            .scalar()
            or 0
        )
        if count >= form.response_limit:
            return {"state": "limit_reached", "closedMessage": settings.get("closedMessage")}

    base_payload = {
        "id": form.id,
        "slug": form.slug,
        "title": form.title,
        "description": form.description,
        "settings": settings,
        "theme": read_theme(form),
        "collectEmail": bool(form.collect_email),
    }

    if form.password_hash and not unlocked:
        return {
            "state": "password_required",
            "form": {**base_payload, "fields": []},
        }

    return {
        "state": "ok",
        "form": {**base_payload, "fields": load_form_fields(db, form.id)},
    }


# Rule evaluation and step order exist twice: here and in frontend/src/lib/form-helpers.ts.
# They must agree, or the server demands answers to questions the visitor never saw.
# tests/logic-cases.json runs against both.

_NUMBER = re.compile(r"[+-]?([0-9]+\.?[0-9]*|\.[0-9]+)([eE][+-]?[0-9]+)?")


def _to_number(value: Any) -> float | None:
    """The value as a number, or None when it is not one (blank, text, a list, a boolean)."""
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str) and _NUMBER.fullmatch(value.strip()):
        return float(value.strip())
    return None


def _to_text(value: Any) -> str:
    """The text JavaScript's String() gives for a JSON value, with "" for null."""
    if value is None:
        return ""
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def evaluate_logic(rule: dict[str, Any], answers: dict[str, Any]) -> bool:
    value = answers.get(rule.get("sourceFieldId"))
    op = rule.get("operator")
    target = rule.get("value")

    if op == "is_empty":
        return value is None or value == "" or value == []
    if op == "is_not_empty":
        return not (value is None or value == "" or value == [])
    if op in ("equals", "not_equals"):
        matches = target in value if isinstance(value, list) else _to_text(value) == _to_text(target)
        return matches if op == "equals" else not matches
    if op in ("contains", "not_contains"):
        found = target in value if isinstance(value, list) else _to_text(target) in _to_text(value)
        return found if op == "contains" else not found
    if op in ("greater_than", "less_than"):
        left, right = _to_number(value), _to_number(target)
        if left is None or right is None:
            return False
        return left > right if op == "greater_than" else left < right
    return False


def is_field_visible(field: dict[str, Any], answers: dict[str, Any]) -> bool:
    logic = field.get("logic") or []
    if not logic:
        return True
    show_rules = [r for r in logic if r.get("action") == "show"]
    hide_rules = [r for r in logic if r.get("action") == "hide"]
    if any(evaluate_logic(r, answers) for r in hide_rules):
        return False
    if show_rules:
        return any(evaluate_logic(r, answers) for r in show_rules)
    return True


def _next_step(
    fields: list[dict[str, Any]], steps: list[int], path: list[int], answers: dict[str, Any]
) -> int | None:
    """The step after the last one in path, or None when the form ends there."""
    current = path[-1]
    known = _answers_on_path(fields, path, answers)
    for field in fields:
        if field["step"] != current or not is_field_visible(field, known):
            continue
        for rule in field.get("logic") or []:
            action = rule.get("action")
            if action not in ("go_to_step", "end_form") or not evaluate_logic(rule, known):
                continue
            if action == "end_form":
                return None
            target = rule.get("targetStep")
            if target in steps and target != current:
                return target
    index = steps.index(current) + 1
    return steps[index] if index < len(steps) else None


def _answers_on_path(
    fields: list[dict[str, Any]], path: list[int], answers: dict[str, Any]
) -> dict[str, Any]:
    """Only answers from steps on the path count: rules must not see skipped or later steps."""
    ids = {f["id"] for f in fields if f["step"] in path}
    return {key: value for key, value in answers.items() if key in ids}


def reachable_fields(
    fields: list[dict[str, Any]], multi_step: bool, answers: dict[str, Any]
) -> list[dict[str, Any]]:
    """The fields this visitor was shown, following the same steps and jumps as the browser."""
    steps = sorted({f["step"] for f in fields})
    if not multi_step or len(steps) < 2:
        known = {f["id"]: answers[f["id"]] for f in fields if f["id"] in answers}
        return [f for f in fields if is_field_visible(f, known)]

    path: list[int] = []
    shown: list[dict[str, Any]] = []
    step: int | None = steps[0]
    # A step already on the path means a jump back that still matches; stop instead of looping.
    while step is not None and step not in path:
        path.append(step)
        known = _answers_on_path(fields, path, answers)
        shown += [f for f in fields if f["step"] == step and is_field_visible(f, known)]
        step = _next_step(fields, steps, path, answers)
    return shown


def save_full_schema(
    db: Session,
    form: Form,
    data: dict[str, Any],
    access: dict[str, Any] | None,
) -> datetime:
    from app.core.security import hash_password

    now = datetime.now(timezone.utc)
    form.title = data["title"]
    form.description = data.get("description")
    form.theme_json = data.get("theme") or DEFAULT_THEME
    form.settings_json = data.get("settings") or DEFAULT_SETTINGS
    form.schema_json = {
        "title": data["title"],
        "description": data.get("description") or "",
    }
    form.updated_at = now

    if access:
        if access.get("clearPassword"):
            form.password_hash = None
        elif access.get("password"):
            form.password_hash = hash_password(access["password"])
        if "expiresAt" in access:
            exp = access.get("expiresAt")
            form.expires_at = datetime.fromtimestamp(exp / 1000, tz=timezone.utc) if exp else None
        if "responseLimit" in access:
            form.response_limit = access.get("responseLimit")
        if "collectEmail" in access:
            form.collect_email = bool(access.get("collectEmail"))

    db.query(FormField).filter(FormField.form_id == form.id).delete()
    fields = sorted(data.get("fields") or [], key=lambda f: f.get("position", 0))
    for idx, f in enumerate(fields):
        db.add(
            FormField(
                id=f.get("id") or generate_field_id(),
                form_id=form.id,
                type=f["type"],
                label=f["label"],
                description=f.get("description"),
                placeholder=f.get("placeholder"),
                required=bool(f.get("required")),
                position=idx,
                step=f.get("step") or 1,
                config_json=f.get("config") or {},
                validation_json=f.get("validation") or {},
                logic_json=f.get("logic") or [],
                created_at=now,
                updated_at=now,
            )
        )
    db.commit()
    return now
