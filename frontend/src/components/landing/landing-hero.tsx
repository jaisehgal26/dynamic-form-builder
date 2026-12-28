import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Shop } from "@/components/shop/shop";
import { buttonClass } from "@/components/ui/button";
import { LandingDemoApp } from "@/components/landing/demo/landing-demo-app";
import { LandingHeader } from "./landing-header";

type LandingHeroProps = {
  session: boolean;
  dashboardHref: string;
};

export function LandingHero({ session, dashboardHref }: LandingHeroProps) {
  return (
    <Shop className="wall-boards border-b-3 border-[#c9a363] pb-12 sm:pb-16">
      <LandingHeader session={session} dashboardHref={dashboardHref} />
      <section className="wrap pt-10 sm:pt-16">
        <h1 className="display max-w-5xl text-5xl leading-[1.05] sm:text-7xl">
          Set the type, press print, and your form is live
        </h1>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-12 gap-y-6">
          <p className="max-w-xl text-pretty text-muted sm:text-lg">
            FormForge is a small print shop for forms. Set your questions by
            hand, hang the sheet on the line, and read every answer as it comes
            in.
          </p>
          <Link
            href={dashboardHref}
            className={buttonClass({ variant: "primary", size: "lg" })}
          >
            {session ? "Open your forms" : "Start free"}
            <ArrowRight />
          </Link>
        </div>
        <p className="mt-12 mb-4 text-sm text-muted">
          This is the real thing. Press a piece of type, change the sheet, then
          hold the press.
        </p>
        <LandingDemoApp dashboardHref={dashboardHref} session={session} />
      </section>
    </Shop>
  );
}
