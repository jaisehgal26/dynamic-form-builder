from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import ms_timestamp, require_session
from app.models import FormEvent, FormResponse
from app.services.analytics import (
    compute_analytics,
    compute_funnel,
    compute_interaction_insights,
)
from app.services.forms import load_form_fields, load_form_for_owner

router = APIRouter()

RANGE_MAP = {"today": 1, "7d": 7, "30d": 30, "all": 3650}


def _since(range_key: str) -> tuple[datetime, int]:
    range_days = RANGE_MAP.get(range_key, 14)
    return datetime.now(timezone.utc) - timedelta(days=range_days), range_days


def _event_filter(form_id: str, since: datetime):
    return (FormEvent.form_id == form_id, FormEvent.created_at >= since)


def _count_events(db: Session, form_id: str, since: datetime) -> dict[str, int]:
    rows = (
        db.query(FormEvent.event_type, func.count())
        .filter(*_event_filter(form_id, since))
        .group_by(FormEvent.event_type)
        .all()
    )
    return {event_type: n for event_type, n in rows}


def _step_view_counts(db: Session, form_id: str, since: datetime) -> dict[int, int]:
    rows = (
        db.query(FormEvent.step, func.count())
        .filter(*_event_filter(form_id, since), FormEvent.event_type == "step_view", FormEvent.step.isnot(None))
        .group_by(FormEvent.step)
        .all()
    )
    return {step: n for step, n in rows}


def _response_totals(db: Session, form_id: str, since: datetime) -> tuple[int, int, dict[str, int]]:
    flt = (FormResponse.form_id == form_id, FormResponse.submitted_at >= since)
    total = db.query(func.count()).select_from(FormResponse).filter(*flt).scalar() or 0
    avg = (
        db.query(func.avg(FormResponse.completion_time_seconds))
        .filter(*flt, FormResponse.completion_time_seconds > 0)
        .scalar()
    )
    day = func.date(FormResponse.submitted_at)
    by_day = {
        (d.isoformat() if isinstance(d, date) else str(d)): n
        for d, n in db.query(day, func.count()).filter(*flt).group_by(day).all()
    }
    return total, round(avg) if avg else 0, by_day


def _answers(db: Session, form_id: str, since: datetime) -> list[dict]:
    # Only the answers column is read (no ORM objects), streamed in batches.
    q = (
        db.query(FormResponse.answers_json)
        .filter(FormResponse.form_id == form_id, FormResponse.submitted_at >= since)
        .yield_per(1000)
    )
    return [row[0] or {} for row in q]


@router.get("/{form_id}/analytics")
def analytics(
    form_id: str,
    range: str = Query("14d"),
    session: dict = Depends(require_session),
    db: Session = Depends(get_db),
):
    load_form_for_owner(db, form_id, session["userId"])
    range_key = range if range in RANGE_MAP else "30d"
    return _build_analytics(db, form_id, range_key)


def _build_analytics(db: Session, form_id: str, range_key: str) -> dict:
    since, range_days = _since(range_key)
    counts = _count_events(db, form_id, since)
    total, avg_seconds, by_day = _response_totals(db, form_id, since)
    agg = {
        "views": counts.get("view", 0),
        "starts": counts.get("start", 0),
        "submissions": total,
        "avg_completion_seconds": avg_seconds,
        "responses_by_day": by_day,
        "step_views": _step_view_counts(db, form_id, since),
    }
    fields = load_form_fields(db, form_id)
    return compute_analytics(fields, agg, _answers(db, form_id, since), range_days)


@router.get("/{form_id}/analytics/funnel")
def funnel(
    form_id: str,
    range: str = Query("30d"),
    session: dict = Depends(require_session),
    db: Session = Depends(get_db),
):
    load_form_for_owner(db, form_id, session["userId"])
    since, _ = _since(range)
    total, _, _ = _response_totals(db, form_id, since)
    return compute_funnel(_step_view_counts(db, form_id, since), total)


@router.get("/{form_id}/analytics/interactions")
def interactions(
    form_id: str,
    range: str = Query("30d"),
    session: dict = Depends(require_session),
    db: Session = Depends(get_db),
):
    load_form_for_owner(db, form_id, session["userId"])
    since, _ = _since(range)
    flt = _event_filter(form_id, since)

    def by_field(event_types: tuple[str, ...]) -> dict[str, int]:
        rows = (
            db.query(FormEvent.field_id, func.count())
            .filter(*flt, FormEvent.event_type.in_(event_types), FormEvent.field_id.isnot(None))
            .group_by(FormEvent.field_id)
            .all()
        )
        return {fid: n for fid, n in rows}

    drop_rows = (
        db.query(FormEvent.step, func.count())
        .filter(*flt, FormEvent.event_type == "drop_off", FormEvent.step.isnot(None))
        .group_by(FormEvent.step)
        .all()
    )
    timeline = [
        {"sessionId": sid, "step": step, "createdAt": ms_timestamp(ts)}
        for sid, step, ts in db.query(FormEvent.session_id, FormEvent.step, FormEvent.created_at)
        .filter(
            *flt,
            FormEvent.event_type == "step_view",
            FormEvent.step.isnot(None),
            FormEvent.session_id.isnot(None),
        )
        .order_by(FormEvent.created_at)
        .yield_per(2000)
    ]
    return compute_interaction_insights(
        load_form_fields(db, form_id),
        by_field(("field_focus", "field_change")),
        by_field(("field_error",)),
        {step: n for step, n in drop_rows},
        timeline,
    )


@router.get("/{form_id}/analytics/questions")
def questions(
    form_id: str,
    range: str = Query("30d"),
    session: dict = Depends(require_session),
    db: Session = Depends(get_db),
):
    load_form_for_owner(db, form_id, session["userId"])
    return {"questions": _build_analytics(db, form_id, range)["questions"]}
