import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { createPageMetadata } from "@/lib/seo";
import { UserProvider } from "@/components/layout/user-context";

export const metadata: Metadata = {
  ...createPageMetadata({
    title: "Your forms",
    description: "Your forms, their answers and their numbers in FormForge.",
    path: "/dashboard",
    noIndex: true,
  }),
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <UserProvider user={{ name: session.name, email: session.email }}>
      {children}
    </UserProvider>
  );
}
