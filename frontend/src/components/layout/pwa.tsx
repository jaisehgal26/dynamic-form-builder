"use client";

import * as React from "react";
import { startPwa } from "@/lib/pwa";

/** Lets the app be installed, and open without a connection. */
export function Pwa() {
  React.useEffect(startPwa, []);
  return null;
}
