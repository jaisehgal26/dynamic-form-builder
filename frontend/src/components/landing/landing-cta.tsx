import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Paper, Shop } from "@/components/shop/shop";
import { buttonClass } from "@/components/ui/button";

type LandingCtaProps = {
  session: boolean;
  dashboardHref: string;
};

/** One sheet on the line, with room for the visitor's own form. */
export function LandingCta({ session, dashboardHref }: LandingCtaProps) {
  return (
    <Shop id="cta" className="wall-boards overflow-x-clip py-20 sm:py-28">
      <div className="relative mx-auto max-w-xl px-5">
        <span
          className="absolute top-0 left-1/2 h-0.5 w-screen -translate-x-1/2 bg-[#c9a363]"
          aria-hidden
        />
        <span className="peg" aria-hidden />
        <Paper className="paper-shadow -rotate-1 px-8 pt-14 pb-12 text-center sm:px-14">
          <h2 className="display text-4xl sm:text-5xl">Yours could hang here</h2>
          <p className="mt-4 text-pretty text-muted">
            A few questions, a press of the lever, and there is a link to send.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href={dashboardHref}
              className={buttonClass({ variant: "primary", size: "lg" })}
            >
              {session ? "Open your forms" : "Create a free account"}
              <ArrowRight />
            </Link>
            {!session && (
              <Link
                href="/login"
                className={buttonClass({ variant: "ghost", size: "lg" })}
              >
                Log in
              </Link>
            )}
          </div>
        </Paper>
      </div>
    </Shop>
  );
}
