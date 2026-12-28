import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { PublicFormRenderer } from "@/components/public-form/public-form-renderer";
import { PasswordGate } from "@/components/public-form/password-gate";
import { ClosedScreen } from "@/components/public-form/closed-screen";
import { LogoMark } from "@/components/brand/logo";
import { JsonLd } from "@/components/seo/json-ld";
import { absoluteUrl } from "@/lib/site";
import { publicFormJsonLd } from "@/lib/seo";
import { serverFetchJson } from "@/lib/server-api";
import type { PublicFormPayload } from "@/types/form";

export const dynamic = "force-dynamic";

type PublicResolution = {
  state: string;
  form?: PublicFormPayload;
  closedMessage?: string;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const r = await serverFetchJson<PublicResolution>(`/api/public/forms/${slug}`);
    if (r.state === "not_found" || !r.form) {
      return {
        title: "Form not found",
        robots: { index: false, follow: false },
      };
    }

    const title = r.form.title;
    const description =
      r.form.description ??
      `Fill out ${r.form.title} — powered by FormForge.`;
    const indexable = r.state === "ok";

    return {
      title,
      description,
      alternates: { canonical: absoluteUrl(`/f/${slug}`) },
      robots: indexable
        ? { index: true, follow: true }
        : { index: false, follow: false },
      openGraph: {
        title,
        description,
        url: absoluteUrl(`/f/${slug}`),
        type: "website",
      },
      twitter: {
        card: "summary",
        title,
        description,
      },
    };
  } catch {
    return {
      title: "Form not found",
      robots: { index: false, follow: false },
    };
  }
}

export default async function PublicFormPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let r: PublicResolution;
  try {
    r = await serverFetchJson<PublicResolution>(`/api/public/forms/${slug}`);
  } catch {
    notFound();
  }

  if (r.state === "not_found") notFound();

  const themeBg = r.form?.theme.backgroundColor;

  return (
    <div
      data-mode="light"
      className="min-h-screen bg-page text-ink"
      style={{ backgroundColor: themeBg }}
    >
      {r.form && r.state === "ok" && (
        <JsonLd data={publicFormJsonLd(r.form)} />
      )}
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:py-14">
        <Link
          href="/"
          className="mb-6 inline-flex rounded-field focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-text"
        >
          <LogoMark size="sm" />
        </Link>

        {r.state === "expired" || r.state === "limit_reached" ? (
          <ClosedScreen variant={r.state as "expired" | "limit_reached"} message={r.closedMessage} />
        ) : r.form && r.state === "password_required" ? (
          <PasswordGate
            slug={slug}
            title={r.form.title}
            description={r.form.description}
            primaryColor={r.form.theme.primaryColor}
          />
        ) : (
          r.form && <PublicFormRenderer form={r.form} />
        )}

        <p className="mt-6 text-center text-sm text-muted">
          Powered by{" "}
          <Link href="/" className="link quiet font-medium text-ink!">
            FormForge
          </Link>
        </p>
      </div>
    </div>
  );
}
