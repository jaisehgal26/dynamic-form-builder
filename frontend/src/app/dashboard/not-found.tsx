import Link from "next/link";
import { HangingPage } from "@/components/shop/shop";
import { buttonClass } from "@/components/ui/button";

export default function FormNotFound() {
  return (
    <main>
      <HangingPage>
        <h1 className="display text-4xl">Form not found</h1>
        <p className="mt-3 mb-7 text-muted">
          It was deleted, or it belongs to another account.
        </p>
        <Link href="/dashboard" className={buttonClass({ variant: "primary" })}>
          Back to your forms
        </Link>
      </HangingPage>
    </main>
  );
}
