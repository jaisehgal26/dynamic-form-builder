import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { ThemeMenu } from "@/components/theme/theme-toggle";
import { LogoMark } from "@/components/brand/logo";

type LandingHeaderProps = {
  session: boolean;
  dashboardHref: string;
};

const navLinks = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
];

/** Sits on the wall, at the top of the hero. */
export function LandingHeader({ session, dashboardHref }: LandingHeaderProps) {
  const focus =
    "rounded-field focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-text";
  return (
    <header className="wrap flex items-center gap-2 py-4">
      <Link href="/" aria-label="FormForge home" className={`mr-auto ${focus}`}>
        <LogoMark />
      </Link>
      <nav className="mr-3 hidden gap-6 text-sm md:flex" aria-label="Page sections">
        {navLinks.map((link) => (
          <a key={link.href} href={link.href} className={`text-muted hover:text-ink ${focus}`}>
            {link.label}
          </a>
        ))}
      </nav>
      <ThemeMenu />
      {session ? (
        <Link href={dashboardHref} className={buttonClass({ variant: "primary" })}>
          Your forms
          <ArrowRight />
        </Link>
      ) : (
        <>
          <Link
            href="/login"
            className={buttonClass({ variant: "ghost", className: "max-sm:hidden!" })}
          >
            Log in
          </Link>
          <Link href="/signup" className={buttonClass({ variant: "primary" })}>
            Start free
          </Link>
        </>
      )}
    </header>
  );
}
