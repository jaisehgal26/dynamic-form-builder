"use client";

import * as React from "react";

/** Loads the UI Kit's scripts after hydration, so they and React never change the page at the same time. */
export function KitBehavior() {
  React.useEffect(() => {
    void import("@jaisehgal26/ui-kit/ui-kit.js");
    void import("@jaisehgal26/ui-kit/charts.js");
  }, []);
  return null;
}
