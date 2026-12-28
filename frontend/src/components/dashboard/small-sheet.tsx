import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Paper } from "@/components/shop/shop";
import type { FieldType, FormSummary } from "@/types/form";
import { cn } from "@/lib/utils";

interface SmallSheetProps {
  form: FormSummary;
  /** Under the title, such as "24 answers". */
  note: string;
  /** The menu in the corner. */
  menu?: React.ReactNode;
  /** How many of the form's questions to print. */
  questions?: number;
  className?: string;
}

/** A form as a small printed sheet. Pressing it anywhere opens the form. */
export function SmallSheet({
  form,
  note,
  menu,
  questions = 3,
  className,
}: SmallSheetProps) {
  return (
    <Paper className={cn("paper-shadow relative flex flex-col overflow-hidden", className)}>
      <div className="h-1.5 shrink-0" style={{ background: form.color }} />
      <div className="flex min-h-0 flex-1 flex-col px-3.5 pt-3 pb-4 max-[23rem]:px-2.5 sm:px-4.5">
        <div className="flex items-start gap-1">
          <h3 className="display min-w-0 flex-1 text-lg leading-tight wrap-anywhere max-[23rem]:text-sm">
            <Link
              href={`/dashboard/forms/${form.id}/builder`}
              draggable={false}
              className="line-clamp-2 outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-primary-text focus-visible:after:ring-inset"
            >
              {form.title}
            </Link>
          </h3>
          {menu && <span className="relative z-1 -mt-1 -mr-2">{menu}</span>}
        </div>
        <p className="mt-1 text-xs text-muted">{note}</p>
        <div className="mt-3 grid min-h-0 gap-2.5 overflow-hidden" aria-hidden>
          {form.firstQuestions.slice(0, questions).map((q, i) => (
            <div key={i} className="grid min-w-0 gap-1">
              <span className="truncate text-[0.6875rem] text-muted">{q.label}</span>
              <TinyAnswer type={q.type} />
            </div>
          ))}
        </div>
      </div>
    </Paper>
  );
}

function TinyAnswer({ type }: { type: FieldType }) {
  if (type === "section_heading") return <span className="h-px bg-edge" />;
  if (type === "rating") {
    return <span className="text-sm leading-none tracking-widest text-edge">★★★★★</span>;
  }
  if (type === "single_choice" || type === "multiple_choice" || type === "nps") {
    return (
      <span className="flex gap-1.5">
        {Array.from({ length: 4 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "size-3 ring-1 ring-edge ring-inset",
              type !== "multiple_choice" && "rounded-full",
            )}
          />
        ))}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "flex items-center justify-end rounded-sm ring-1 ring-edge ring-inset",
        type === "long_text" ? "h-7" : "h-4",
      )}
    >
      {type === "dropdown" && <ChevronDown className="mr-1 size-2.5 text-muted" />}
    </span>
  );
}
