import Link from "next/link";
import { HangingPage } from "@/components/shop/shop";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main>
      <HangingPage>
        <h1 className="display text-4xl">This sheet is blank</h1>
        <p className="mt-3 mb-7 text-muted">
          There is no page at this address. It may have moved, or the link is
          missing a piece.
        </p>
        <Link href="/" className={buttonClass({ variant: "primary" })}>
          Go to the home page
        </Link>
      </HangingPage>
    </main>
  );
}
