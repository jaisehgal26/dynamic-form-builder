import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { PrintShop } from "@/components/dashboard/print-shop";
import { serverFetchJson } from "@/lib/server-api";
import type { FormSummary } from "@/types/form";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const { forms } = await serverFetchJson<{ forms: FormSummary[] }>("/api/forms");
  return <PrintShop forms={forms} />;
}
