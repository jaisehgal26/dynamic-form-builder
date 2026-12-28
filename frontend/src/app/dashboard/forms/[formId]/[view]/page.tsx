import { notFound } from "next/navigation";
import { findView } from "@/lib/form-views";

/** The layout draws the screen. This only turns away addresses that do not exist. */
export default async function FormViewPage({
  params,
}: {
  params: Promise<{ view: string }>;
}) {
  if (!findView((await params).view)) notFound();
  return null;
}
