"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { brandColor } from "@/lib/brand-color";

interface PasswordGateProps {
  slug: string;
  title: string;
  description?: string | null;
  primaryColor?: string;
}

export function PasswordGate({
  slug,
  title,
  description,
  primaryColor,
}: PasswordGateProps) {
  const router = useRouter();
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/public/forms/${slug}/verify-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Incorrect password.");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Incorrect password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-6 sm:p-10" style={brandColor(primaryColor)}>
      <EmptyState
        className="p-0"
        heading="h1"
        icon={Lock}
        title={title}
        description={
          description ||
          "This form is password-protected. Enter the password to continue."
        }
      />
      <form onSubmit={onSubmit} className="mt-3 grid gap-4">
        <Field label="Password" error={error}>
          <Input
            type="password"
            size="lg"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            required
            aria-invalid={!!error || undefined}
            placeholder="Enter password"
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={!password}
          loading={loading}
        >
          Continue
        </Button>
      </form>
    </div>
  );
}
