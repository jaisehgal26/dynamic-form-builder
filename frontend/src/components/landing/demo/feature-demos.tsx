"use client";

import * as React from "react";
import { Check, Download, Lock } from "lucide-react";
import { PublicFormRenderer } from "@/components/public-form/public-form-renderer";
import { FieldRenderer } from "@/components/public-form/field-renderer";
import { Button } from "@/components/ui/button";
import { ColorField } from "@/components/ui/color-field";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/loading";
import { toast } from "@/lib/toast";
import { cn, formatRelative } from "@/lib/utils";
import { FIELD_TYPE_LABELS, type FormFieldDef } from "@/types/form";
import { DemoAnalyticsPanel } from "./demo-analytics-panel";
import {
  DEMO_PASSWORD,
  DEMO_RESPONSE_ROWS,
  DEMO_SETTINGS,
  DEMO_THEME,
  createDemoFields,
  createDemoPublicForm,
} from "./demo-data";

/** What the chips on the home page show. */
export const FEATURES: {
  name: string;
  title: string;
  description: string;
  Demo: React.ComponentType;
}[] = [
  {
    name: "Rules",
    title: "Questions that follow the answer",
    description:
      "Show, hide or skip questions depending on what someone answered. Choose Manager and see what is asked next.",
    Demo: LogicFeatureDemo,
  },
  {
    name: "Pages",
    title: "One page at a time",
    description:
      "Split a long form with a page break. People see how far along they are, and can always go back.",
    Demo: StepsFeatureDemo,
  },
  {
    name: "Numbers",
    title: "See where people stop",
    description:
      "How many opened it, how many sent it, and the exact page where the others left. These are example numbers.",
    Demo: DemoAnalyticsPanel,
  },
  {
    name: "Your colors",
    title: "It looks like you, not like us",
    description:
      "Your visitors only see your form, in your own colors, on any phone.",
    Demo: BrandFeatureDemo,
  },
  {
    name: "Password",
    title: "Only for who you choose",
    description:
      "Put a password on a form, close it on a date, or stop after a number of answers.",
    Demo: PasswordFeatureDemo,
  },
  {
    name: "Saving",
    title: "Nothing to save",
    description:
      "Every change is kept as you make it, and you can undo your way back.",
    Demo: AutosaveFeatureDemo,
  },
  {
    name: "Export",
    title: "Your answers are yours",
    description: "Download all of them as a CSV file whenever you like.",
    Demo: ExportFeatureDemo,
  },
];

function DemoShell({
  title,
  action,
  center,
  flush,
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  center?: boolean;
  /** No space around the content. */
  flush?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full flex-col overflow-hidden bg-surface">
      {title && (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 py-2 text-sm text-muted">
          {title}
          {action}
        </div>
      )}
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          !flush && "p-4",
          center && "grid content-center justify-items-center",
        )}
      >
        {children}
      </div>
    </div>
  );
}

function LogicFeatureDemo() {
  const form = React.useMemo(
    () =>
      createDemoPublicForm(createDemoFields().slice(0, 4), {
        settings: { ...DEMO_SETTINGS, multiStep: false, showProgressBar: false },
      }),
    [],
  );

  return (
    <DemoShell title='Select "Manager" to reveal team size'>
      <PublicFormRenderer preview inheritSurface form={form} />
    </DemoShell>
  );
}

function StepsFeatureDemo() {
  const form = React.useMemo(
    () => createDemoPublicForm(createDemoFields()),
    [],
  );

  return (
    <DemoShell title="Multi-step: use Next to advance">
      <PublicFormRenderer preview inheritSurface form={form} />
    </DemoShell>
  );
}

function AutosaveFeatureDemo() {
  const [title, setTitle] = React.useState("Customer onboarding");
  const [status, setStatus] = React.useState<"idle" | "saving" | "saved">("saved");
  const [savedAt, setSavedAt] = React.useState(() => Date.now());

  React.useEffect(() => {
    setStatus("saving");
    const t = window.setTimeout(() => {
      setStatus("saved");
      setSavedAt(Date.now());
    }, 500);
    return () => window.clearTimeout(t);
  }, [title]);

  return (
    <DemoShell
      center
      title="Autosave"
      action={
        <span className="flex items-center gap-1.5">
          {status === "saving" ? (
            <>
              <Spinner />
              Saving…
            </>
          ) : (
            <>
              <Check className="size-4 text-success-text" aria-hidden />
              Saved {formatRelative(savedAt)}
            </>
          )}
        </span>
      }
    >
      <Field
        className="w-full max-w-sm"
        label="Form title"
        hint="Edits save automatically, just like the real builder."
      >
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
    </DemoShell>
  );
}

const BRAND_COLORS = [
  ["Royal blue", "#1d44b9"],
  ["Peacock", "#0b6b7c"],
  ["Emerald", "#0a7c57"],
  ["Amethyst", "#6a35a8"],
  ["Wine", "#90173f"],
] as const;

function BrandFeatureDemo() {
  const [primaryColor, setPrimaryColor] = React.useState("#1d44b9");
  const form = React.useMemo(
    () =>
      createDemoPublicForm(
        [
          {
            id: "brand_name",
            type: "short_text",
            label: "Your name",
            required: true,
            position: 0,
            step: 1,
            config: {},
            validation: {},
            logic: [],
            placeholder: "Alex",
          },
          {
            id: "brand_rating",
            type: "rating",
            label: "How was your experience?",
            required: false,
            position: 1,
            step: 1,
            config: { maxRating: 5, ratingIcon: "star" },
            validation: {},
            logic: [],
          },
        ],
        {
          title: "Product feedback",
          settings: { ...DEMO_SETTINGS, multiStep: false, showProgressBar: false },
          theme: { ...DEMO_THEME, primaryColor },
        },
      ),
    [primaryColor],
  );

  return (
    <DemoShell>
      <div className="mb-5">
        <ColorField
          label="Brand color"
          value={primaryColor}
          onValueChange={setPrimaryColor}
          colors={BRAND_COLORS}
        />
      </div>
      <PublicFormRenderer preview inheritSurface form={form} />
    </DemoShell>
  );
}

function PasswordFeatureDemo() {
  const [password, setPassword] = React.useState("");
  const [unlocked, setUnlocked] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    window.setTimeout(() => {
      if (password === DEMO_PASSWORD) {
        setUnlocked(true);
        toast.success("Access granted");
      } else {
        setError("Incorrect password. Hint: welcome");
      }
      setLoading(false);
    }, 400);
  };

  if (unlocked) {
    return (
      <DemoShell center>
        <div className="w-full max-w-sm">
          <FieldRenderer
            field={createDemoFields()[0]}
            value=""
            onChange={() => {}}
          />
          <p className="mt-4 text-center text-sm text-muted">
            Form unlocked. The password was{" "}
            <strong className="font-medium text-ink">{DEMO_PASSWORD}</strong>.
          </p>
        </div>
      </DemoShell>
    );
  }

  return (
    <DemoShell center>
      <EmptyState
        className="p-0"
        icon={Lock}
        title="Protected form"
        description={
          <>
            Enter <strong className="text-ink">{DEMO_PASSWORD}</strong> to
            continue
          </>
        }
      />
      <form onSubmit={onSubmit} className="mt-6 grid w-full max-w-xs gap-3">
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          aria-label="Password"
          aria-invalid={!!error || undefined}
        />
        {error && (
          <p className="text-sm text-danger-text" role="alert">
            {error}
          </p>
        )}
        <Button
          type="submit"
          variant="primary"
          disabled={!password}
          loading={loading}
        >
          Continue
        </Button>
      </form>
    </DemoShell>
  );
}

function ExportFeatureDemo() {
  const [exported, setExported] = React.useState(false);

  const handleExport = () => {
    setExported(true);
    toast.success("Downloaded customer-onboarding-responses.csv");
  };

  return (
    <DemoShell
      flush
      title="Responses"
      action={
        <Button size="sm" onClick={handleExport}>
          <Download />
          Export CSV
        </Button>
      }
    >
      <table className="table sm">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col" className="max-sm:hidden">
              Email
            </th>
            <th scope="col">Role</th>
            <th scope="col">NPS</th>
          </tr>
        </thead>
        <tbody>
          {DEMO_RESPONSE_ROWS.map((row) => (
            <tr key={row.email}>
              <td className="font-medium!">{row.name}</td>
              <td className="text-muted max-sm:hidden">{row.email}</td>
              <td>{row.role}</td>
              <td className="tabular-nums">{row.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {exported && (
        <p className="p-4 text-center text-sm text-success-text">
          Export ready. Your data stays yours.
        </p>
      )}
    </DemoShell>
  );
}
