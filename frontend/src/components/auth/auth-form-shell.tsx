import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";

type AuthFormShellProps = {
  title: string;
  description: string;
  children: React.ReactNode;
};

/** The top of the sheet that hangs on the sign-in pages. */
export function AuthFormShell({ title, description, children }: AuthFormShellProps) {
  return (
    <>
      <Link
        href="/"
        aria-label="FormForge home"
        className="inline-flex rounded-field focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-text"
      >
        <LogoMark />
      </Link>
      <h1 className="display mt-8 text-4xl">{title}</h1>
      <p className="mt-1.5 mb-7 text-muted">{description}</p>
      {children}
    </>
  );
}
