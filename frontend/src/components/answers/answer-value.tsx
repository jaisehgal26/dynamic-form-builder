import { Star } from "lucide-react";
import type { FormFieldDef } from "@/types/form";

/** What someone answered, as text. Choices are named by their label. */
export function answerText(field: FormFieldDef, value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  const label = (v: unknown) =>
    field.config.options?.find((o) => o.value === v)?.label ?? String(v);
  return Array.isArray(value) ? value.map(label).join(", ") : label(value);
}

/** The same answer as it is drawn on a sheet. */
export function AnswerValue({ field, value }: { field: FormFieldDef; value: unknown }) {
  const text = answerText(field, value);
  if (!text) return <span className="text-muted">No answer</span>;
  if (field.type === "rating") {
    const max = field.config.maxRating ?? 5;
    return (
      <span className="flex flex-wrap items-center gap-1 text-primary-text" title={`${text} of ${max}`}>
        {Array.from({ length: max }, (_, i) => (
          <Star
            key={i}
            className={i < Number(value) ? "size-5" : "size-5 text-edge"}
            fill="currentColor"
            strokeWidth={0}
            aria-hidden
          />
        ))}
        <span className="sr-only">
          {text} of {max}
        </span>
      </span>
    );
  }
  if (field.type === "nps") return <>{text} out of 10</>;
  return <>{text}</>;
}
