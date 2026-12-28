import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";

export function LandingFooter() {
  return (
    <footer className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-5 py-8 text-sm text-muted">
      <LogoMark className="text-ink" />
      <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Footer">
        <a className="hover:text-ink" href="#features">Features</a>
        <a className="hover:text-ink" href="#how-it-works">How it works</a>
        <Link className="hover:text-ink" href="/login">Log in</Link>
        <Link className="hover:text-ink" href="/signup">Sign up</Link>
      </nav>
      <p>© {new Date().getFullYear()} FormForge</p>
    </footer>
  );
}
