import * as React from "react";
import { cn } from "@/lib/utils";

/** Deep blue ground. Kit parts inside it turn light on blue. */
export function Shop({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-mode="dark" className={cn("shop", className)} {...props} />;
}

/** A sheet of paper. It stays light in the dark theme. */
export function Paper({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-theme="royal"
      data-mode="light"
      className={cn("paper", className)}
      {...props}
    />
  );
}

/** A whole page with one sheet hanging in the middle: sign-in, and messages. */
export function HangingPage({ children }: { children: React.ReactNode }) {
  return (
    <Shop className="wall-boards grid min-h-dvh grid-cols-1 content-center overflow-x-clip py-16">
      <div className="relative mx-auto w-full max-w-md px-5">
        <span
          className="absolute top-0 left-1/2 h-0.5 w-screen -translate-x-1/2 bg-[#c9a363]"
          aria-hidden
        />
        <span className="peg" aria-hidden />
        <Paper className="paper-shadow px-7 pt-12 pb-9 sm:px-10">{children}</Paper>
      </div>
    </Shop>
  );
}
