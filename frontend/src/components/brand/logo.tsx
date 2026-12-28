import Image from "next/image";
import { cn } from "@/lib/utils";

const LOGO_MARK_SRC = "/brand/logo-mark.svg";

type LogoProps = {
  size?: number;
  className?: string;
};

export function Logo({ size = 32, className }: LogoProps) {
  return (
    <Image
      src={LOGO_MARK_SRC}
      alt=""
      width={size}
      height={size}
      className={cn("shrink-0", className)}
      aria-hidden
    />
  );
}

type LogoMarkProps = {
  size?: "sm" | "md" | "lg";
  className?: string;
};

const ICON_SIZE = {
  sm: 24,
  md: 28,
  lg: 32,
} as const;

export function LogoMark({ size = "md", className }: LogoMarkProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 max-[22rem]:gap-1.5", className)}>
      <Logo size={ICON_SIZE[size]} />
      <span className="display text-xl leading-none max-[22rem]:text-base">FormForge</span>
    </span>
  );
}
