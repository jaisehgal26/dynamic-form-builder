"use client";

import * as React from "react";
import {
  CheckCircle2,
  Hash,
  Lock,
  PaintBucket,
  Settings as SettingsIcon,
} from "lucide-react";
import { useBuilderStore } from "@/stores/use-builder-store";
import { Card } from "@/components/ui/card";
import { ColorField } from "@/components/ui/color-field";
import { DateTimeInput } from "@/components/ui/date-field";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export function SettingsPanel() {
  return (
    <div className="mx-auto grid max-w-2xl gap-4">
      <Card
        icon={<SettingsIcon />}
        title="General"
        description="Basic behavior of your form."
      >
        <GeneralSection />
      </Card>
      <Card
        icon={<Lock />}
        title="Access"
        description="Who can view and submit this form."
      >
        <AccessSection />
      </Card>
      <Card
        icon={<Hash />}
        title="Submission"
        description="What happens when someone submits."
      >
        <SubmissionSection />
      </Card>
      <Card
        icon={<CheckCircle2 />}
        title="After submit"
        description="Customize the post-submission experience."
      >
        <AfterSubmitSection />
      </Card>
      <Card
        icon={<PaintBucket />}
        title="Appearance"
        description="Brand colors used on the public form."
      >
        <AppearanceSection />
      </Card>
    </div>
  );
}

function GeneralSection() {
  const settings = useBuilderStore((s) => s.settings);
  const updateSettings = useBuilderStore((s) => s.updateSettings);

  return (
    <ul className="list plain">
      <SettingRow
        label="Multi-step form"
        description="Break the form into multiple pages."
        checked={settings.multiStep}
        onCheckedChange={(multiStep) => updateSettings({ multiStep })}
      />
      <SettingRow
        label="Show progress bar"
        description="Display step progress to respondents."
        checked={settings.showProgressBar}
        onCheckedChange={(showProgressBar) =>
          updateSettings({ showProgressBar })
        }
      />
      <SettingRow
        label="Show question numbers"
        description="Display Question 1, 2, 3… above each field."
        checked={!!settings.showQuestionNumbers}
        onCheckedChange={(showQuestionNumbers) =>
          updateSettings({ showQuestionNumbers })
        }
      />
    </ul>
  );
}

const MIN_PASSWORD = 4;

function AccessSection() {
  const access = useBuilderStore((s) => s.access);
  const updateAccess = useBuilderStore((s) => s.updateAccess);
  const [pwInput, setPwInput] = React.useState("");
  // On, but with no password typed yet: the form is still open to everyone.
  const [choosingPassword, setChoosingPassword] = React.useState(false);
  const passwordOn =
    access.hasPassword || !!access.password || choosingPassword;

  return (
    <ul className="list plain">
      <SettingRow
        label="Password protect"
        description="Require a password before viewing or submitting."
        checked={passwordOn}
        onCheckedChange={(v) => {
          setChoosingPassword(v);
          if (!v) {
            updateAccess({
              password: null,
              clearPassword: true,
              hasPassword: false,
            });
            setPwInput("");
          }
        }}
      >
        {passwordOn && (
          <Field
            label={
              access.hasPassword
                ? "Update password (leave blank to keep current)"
                : "Set password (min. 4 characters)"
            }
            hint={
              access.hasPassword || access.password
                ? undefined
                : "The form stays open to everyone until you set one."
            }
          >
            <Input
              type="password"
              value={pwInput}
              placeholder={access.hasPassword ? "••••••" : "Enter a password"}
              onChange={(e) => {
                const next = e.target.value;
                setPwInput(next);
                // Autosave runs while you type, so a short one is not sent.
                updateAccess(
                  next.length >= MIN_PASSWORD
                    ? { password: next, clearPassword: false }
                    : { password: null },
                );
              }}
            />
          </Field>
        )}
      </SettingRow>
      <SettingRow
        label="Set an expiry date"
        description="Form stops accepting responses after this time."
        checked={!!access.expiresAt}
        onCheckedChange={(v) =>
          updateAccess({
            expiresAt: v ? Date.now() + 7 * 24 * 60 * 60 * 1000 : null,
          })
        }
      >
        {!!access.expiresAt && (
          <div className="grid gap-2 text-sm font-medium">
            Closes at (your local time)
            <DateTimeInput
              label="Closes at"
              value={access.expiresAt}
              onValueChange={(expiresAt) => updateAccess({ expiresAt })}
            />
          </div>
        )}
      </SettingRow>
      <SettingRow
        label="Limit total responses"
        description="Stop accepting responses after a maximum is reached."
        checked={!!access.responseLimit}
        onCheckedChange={(v) => updateAccess({ responseLimit: v ? 100 : null })}
      >
        {!!access.responseLimit && (
          <Field label="Maximum responses">
            <Input
              type="number"
              min={1}
              value={access.responseLimit ?? ""}
              onChange={(e) =>
                updateAccess({
                  responseLimit: e.target.value
                    ? Math.max(1, Number(e.target.value))
                    : null,
                })
              }
            />
          </Field>
        )}
      </SettingRow>
    </ul>
  );
}

function SubmissionSection() {
  const access = useBuilderStore((s) => s.access);
  const updateAccess = useBuilderStore((s) => s.updateAccess);
  const settings = useBuilderStore((s) => s.settings);
  const updateSettings = useBuilderStore((s) => s.updateSettings);

  return (
    <>
      <ul className="list plain">
        <SettingRow
          label="Collect respondent email"
          description="Add an email field automatically before submit."
          checked={!!access.collectEmail}
          onCheckedChange={(collectEmail) => updateAccess({ collectEmail })}
        />
        <SettingRow
          label="Allow multiple submissions"
          description="Let the same person submit more than once."
          checked={settings.allowMultipleSubmissions}
          onCheckedChange={(allowMultipleSubmissions) =>
            updateSettings({ allowMultipleSubmissions })
          }
        />
      </ul>
      <Field label="Submit button text">
        <Input
          placeholder="Submit"
          value={settings.submitButtonText ?? ""}
          onChange={(e) =>
            updateSettings({ submitButtonText: e.target.value || undefined })
          }
        />
      </Field>
    </>
  );
}

function AfterSubmitSection() {
  const settings = useBuilderStore((s) => s.settings);
  const updateSettings = useBuilderStore((s) => s.updateSettings);

  return (
    <div className="mt-1 grid gap-4">
      <Field label="Thank-you message">
        <Textarea
          value={settings.thankYouMessage}
          onChange={(e) => updateSettings({ thankYouMessage: e.target.value })}
          rows={2}
        />
      </Field>
      <Field
        label="Redirect URL (optional)"
        hint="Send respondents here after submitting. Leave blank to show the thank-you message."
      >
        <Input
          placeholder="https://example.com/thanks"
          value={settings.redirectUrl ?? ""}
          onChange={(e) =>
            updateSettings({ redirectUrl: e.target.value || undefined })
          }
        />
      </Field>
      <Field label="Closed-form message">
        <Textarea
          value={settings.closedMessage ?? ""}
          onChange={(e) =>
            updateSettings({ closedMessage: e.target.value || undefined })
          }
          rows={2}
          placeholder="Shown when the form is expired or has reached its response limit."
        />
      </Field>
    </div>
  );
}

const PRIMARY_COLORS = [
  ["Black", "#0a0a0a"],
  ["Royal blue", "#1d44b9"],
  ["Peacock", "#0b6b7c"],
  ["Emerald", "#0a7c57"],
  ["Amethyst", "#6a35a8"],
  ["Wine", "#90173f"],
  ["Copper", "#a4552a"],
] as const;

const BACKGROUND_COLORS = [
  ["White", "#ffffff"],
  ["Mist", "#f3f5fa"],
  ["Ivory", "#fbf8f1"],
  ["Sage", "#f1f6f2"],
  ["Lilac", "#f6f3fa"],
  ["Blush", "#fbf3f4"],
] as const;

function AppearanceSection() {
  const theme = useBuilderStore((s) => s.theme);
  const updateTheme = useBuilderStore((s) => s.updateTheme);

  return (
    <div className="mt-1 grid gap-6 sm:grid-cols-2">
      <ColorField
        label="Primary color"
        value={theme.primaryColor}
        colors={PRIMARY_COLORS}
        onValueChange={(primaryColor) => updateTheme({ primaryColor })}
      />
      <ColorField
        label="Background"
        value={theme.backgroundColor}
        colors={BACKGROUND_COLORS}
        onValueChange={(backgroundColor) => updateTheme({ backgroundColor })}
      />
    </div>
  );
}

/** One switch, and the extra controls it turns on. */
function SettingRow({
  label,
  description,
  checked,
  onCheckedChange,
  children,
}: {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children?: React.ReactNode;
}) {
  return (
    <li>
      <div className="grid min-w-0 flex-1 gap-3">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span className="min-w-0">
            <span className="block font-medium">{label}</span>
            <span className="block text-muted">{description}</span>
          </span>
          <Switch checked={checked} onCheckedChange={onCheckedChange} />
        </label>
        {children}
      </div>
    </li>
  );
}
