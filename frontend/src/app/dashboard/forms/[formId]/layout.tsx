import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { BuilderShell } from "@/components/builder/builder-shell";
import { serverFetchJson } from "@/lib/server-api";
import type { FormFieldDef, FormSettings, FormTheme } from "@/types/form";

export const dynamic = "force-dynamic";

interface FormData {
  form: {
    id: string;
    title: string;
    description: string | null;
    slug: string;
    status: "draft" | "published" | "archived";
    updatedAt: number;
    responseCount: number;
    settings: FormSettings;
    theme: FormTheme;
    fields: FormFieldDef[];
    hasPassword: boolean;
    expiresAt: number | null;
    responseLimit: number | null;
    collectEmail: boolean;
  };
}

/** Every part of a form is one screen, which stays while the address changes. */
export default async function FormLayout({
  params,
  children,
}: {
  params: Promise<{ formId: string }>;
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { formId } = await params;

  let form: FormData["form"];
  try {
    ({ form } = await serverFetchJson<FormData>(`/api/forms/${formId}`));
  } catch {
    notFound();
  }

  return (
    <>
      <BuilderShell
        key={form.id}
        formId={form.id}
        title={form.title}
        description={form.description ?? ""}
        slug={form.slug}
        status={form.status}
        updatedAt={form.updatedAt}
        responseCount={form.responseCount}
        initialFields={form.fields}
        initialSettings={form.settings}
        initialTheme={form.theme}
        initialAccess={{
          hasPassword: form.hasPassword,
          expiresAt: form.expiresAt,
          responseLimit: form.responseLimit,
          collectEmail: form.collectEmail,
        }}
      />
      {children}
    </>
  );
}
