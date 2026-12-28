"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { HangingPage } from "@/components/shop/shop";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main>
      <HangingPage>
        <h1 className="display text-4xl">Something went wrong</h1>
        <p className="mt-3 mb-7 text-muted">
          That is on us. Try again, or come back in a moment.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => reset()}>
            Try again
          </Button>
          <Button onClick={() => (window.location.href = "/")}>Go home</Button>
        </div>
      </HangingPage>
    </main>
  );
}
