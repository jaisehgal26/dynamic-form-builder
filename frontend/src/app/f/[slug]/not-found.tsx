import Link from "next/link";
import { FileSearch } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function NotFound() {
  return (
    <div
      data-mode="light"
      className="grid min-h-screen place-items-center bg-page p-4 text-ink"
    >
      <div className="card">
        <EmptyState
          heading="h1"
          icon={FileSearch}
          title="Form not found"
          description="This form is not published, has been deleted, or never existed."
        >
          <Link href="/" className={buttonClass()}>
            Back to FormForge
          </Link>
        </EmptyState>
      </div>
    </div>
  );
}
