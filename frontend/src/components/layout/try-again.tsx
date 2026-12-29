"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";

const reload = () => window.location.reload();

/** Loads the page again on a click, or as soon as the connection is back. */
export function TryAgain() {
  React.useEffect(() => {
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, []);

  return (
    <Button variant="primary" onClick={reload}>
      Try again
    </Button>
  );
}
