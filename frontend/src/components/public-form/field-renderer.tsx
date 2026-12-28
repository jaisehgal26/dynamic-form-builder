"use client";

import * as React from "react";
import type { FormFieldDef } from "@/types/form";
import { Button } from "@/components/ui/button";
import { Choice } from "@/components/ui/choice";
import { DateInput } from "@/components/ui/date-field";
import { Input, Textarea } from "@/components/ui/input";
import { Rating } from "@/components/ui/rating";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";

interface FieldRendererProps {
  field: FormFieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  error?: string | null;
}

export function FieldRenderer({ field, error, ...control }: FieldRendererProps) {
  if (field.type === "section_heading") {
    const Heading = field.config.headingLevel ?? "h2";
    return (
      <div className="grid gap-1 pt-2">
        <Heading
          className={cn(
            "font-semibold tracking-tight",
            Heading === "h1" && "text-3xl",
            Heading === "h2" && "text-xl",
          )}
        >
          {field.label}
        </Heading>
        {field.description && (
          <p className="text-sm text-muted">{field.description}</p>
        )}
      </div>
    );
  }

  if (field.type === "page_break") return null;

  return (
    <div className="grid gap-2">
      <label htmlFor={field.id} className="font-medium">
        {field.label}
        {field.required && (
          <span className="ml-1 text-danger-text" aria-hidden>
            *
          </span>
        )}
      </label>
      {field.description && (
        <p className="-mt-1 text-sm text-muted">{field.description}</p>
      )}
      <FieldControl field={field} invalid={!!error} {...control} />
      {error && (
        <p className="text-sm text-danger-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const INPUT_TYPES = {
  short_text: "text",
  email: "email",
  phone: "tel",
  number: "number",
} as const;

function FieldControl({
  field,
  value,
  onChange,
  onFocus,
  onBlur,
  invalid,
}: Omit<FieldRendererProps, "error"> & { invalid: boolean }) {
  const name = React.useId();
  const text = {
    id: field.id,
    value: (value as string) ?? "",
    onFocus,
    onBlur,
    placeholder: field.placeholder ?? "",
    required: field.required,
    "aria-invalid": invalid || undefined,
    size: "lg" as const,
  };
  const options = field.config.options ?? [];

  switch (field.type) {
    case "short_text":
    case "email":
    case "phone":
    case "number":
      return (
        <Input
          {...text}
          type={INPUT_TYPES[field.type]}
          inputMode={field.type === "phone" ? "tel" : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "long_text":
      return (
        <Textarea
          {...text}
          rows={4}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "date":
      return <DateInput {...text} onValueChange={onChange} />;
    case "single_choice":
      return (
        <div className="grid gap-2" role="radiogroup" aria-label={field.label}>
          {options.map((opt) => (
            <Choice
              key={opt.id}
              type="radio"
              name={name}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
            >
              {opt.label}
            </Choice>
          ))}
        </div>
      );
    case "multiple_choice": {
      const chosen = Array.isArray(value) ? (value as string[]) : [];
      return (
        <div className="grid gap-2" role="group" aria-label={field.label}>
          {options.map((opt) => (
            <Choice
              key={opt.id}
              type="checkbox"
              checked={chosen.includes(opt.value)}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...chosen, opt.value]
                    : chosen.filter((v) => v !== opt.value),
                )
              }
            >
              {opt.label}
            </Choice>
          ))}
        </div>
      );
    }
    case "dropdown":
      return (
        <Select
          id={field.id}
          size="lg"
          aria-invalid={invalid || undefined}
          placeholder="Select an option"
          value={(value as string) ?? ""}
          options={options}
          onValueChange={onChange}
        />
      );
    case "rating":
      return (
        <Rating
          label={field.label}
          value={Number(value ?? 0)}
          max={field.config.maxRating ?? 5}
          shape={field.config.ratingIcon}
          onValueChange={onChange}
        />
      );
    case "nps": {
      const labels = field.config.npsLabels;
      return (
        <div className="grid gap-2" role="group" aria-label={field.label}>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 11 }, (_, i) => {
              const active =
                value !== null && value !== undefined && Number(value) === i;
              return (
                <Button
                  key={i}
                  icon
                  variant={active ? "primary" : "default"}
                  className="tabular-nums"
                  aria-pressed={active}
                  onClick={() => onChange(i)}
                >
                  {i}
                </Button>
              );
            })}
          </div>
          {(labels?.low || labels?.high) && (
            <div className="flex justify-between text-sm text-muted">
              <span>{labels?.low}</span>
              <span>{labels?.high}</span>
            </div>
          )}
        </div>
      );
    }
    case "file_upload":
      return (
        <div className="rounded-field border border-dashed border-edge p-6 text-center text-sm text-muted">
          File upload is not enabled in this preview build.
        </div>
      );
    default:
      return null;
  }
}
