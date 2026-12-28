"use client";

import * as React from "react";
import { ExternalLink, Link2 } from "lucide-react";
import { Shop } from "@/components/shop/shop";
import { Button, buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const HOLD_MS = 900;

interface PressProps {
  published: boolean;
  busy: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
  onShare: () => void;
  /** Opens the live form. */
  url?: string;
}

/**
 * Hold the button and the press comes down: the form is published. Enter and
 * Space publish at once, and so does Publish in the form's menu.
 */
export function Press({ published, busy, onPublish, onUnpublish, onShare, url }: PressProps) {
  const [holding, setHolding] = React.useState(false);
  const [short, setShort] = React.useState(false);
  const timer = React.useRef<number>(undefined);

  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  const start = () => {
    if (busy) return;
    setHolding(true);
    setShort(false);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setHolding(false);
      onPublish();
    }, HOLD_MS);
  };
  const stop = () => {
    if (timer.current === undefined) return;
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
    setShort(true);
  };

  return (
    <Shop className="shrink-0 rounded-card bg-(--shop-case) p-4.5">
      <h2 className="display text-2xl">{published ? "On the line" : "Press"}</h2>
      <p className="mt-1 text-sm text-muted" role="status">
        {published
          ? "Anyone with the link can fill it in. Your changes are printed as you make them."
          : short
            ? "Keep holding until the press is all the way down."
            : "Hold to print, and your form is live."}
      </p>
      {published ? (
        <div className="mt-4 grid gap-2">
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noreferrer noopener"
              className={buttonClass({ variant: "primary" })}
            >
              <ExternalLink />
              Open the form
            </a>
          )}
          <Button onClick={onShare}>
            <Link2 />
            Share
          </Button>
          <Button variant="ghost" loading={busy} onClick={onUnpublish}>
            Unpublish
          </Button>
        </div>
      ) : (
        <>
          <PressDrawing down={holding || busy} />
          <Button
            variant="primary"
            className="relative w-full touch-none overflow-hidden active:scale-100!"
            loading={busy}
            onPointerDown={(e) => e.button === 0 && start()}
            onPointerUp={stop}
            onPointerLeave={stop}
            onPointerCancel={stop}
            onContextMenu={(e) => e.preventDefault()}
            /* No pointer: a key or a screen reader pressed it. */
            onClick={(e) => e.detail === 0 && !busy && onPublish()}
          >
            <span
              className={cn(
                "absolute inset-0 origin-left bg-brass ease-linear",
                holding ? "scale-x-100 transition-transform" : "scale-x-0",
              )}
              style={{ transitionDuration: `${HOLD_MS}ms` }}
              aria-hidden
            />
            <span className="relative">Hold to print</span>
          </Button>
        </>
      )}
    </Shop>
  );
}

function PressDrawing({ down }: { down: boolean }) {
  const move = (transform: string): React.CSSProperties => ({
    transform: down ? transform : "none",
    transition: `transform ${down ? HOLD_MS : 250}ms ${down ? "ease-in" : "ease-out"}`,
  });
  return (
    <svg viewBox="0 0 230 118" className="my-2 w-full" aria-hidden>
      <rect x="28" y="6" width="150" height="13" rx="5" fill="#2f55d0" />
      <rect x="34" y="19" width="9" height="82" fill="#2446b8" />
      <rect x="163" y="19" width="9" height="82" fill="#2446b8" />
      <g style={move("translateY(20px)")}>
        <rect x="97" y="14" width="12" height="42" fill="#dcb977" />
        <rect x="50" y="52" width="106" height="16" rx="2" fill="#2f55d0" />
      </g>
      <g style={{ ...move("rotate(24deg)"), transformOrigin: "103px 32px" }}>
        <path d="M103 32 L204 20" stroke="#dcb977" strokeWidth="7" strokeLinecap="round" />
        <circle cx="206" cy="20" r="11" fill="#9b1c31" />
      </g>
      <rect x="58" y="86" width="90" height="5" fill="#fffdf9" />
      <rect x="28" y="91" width="150" height="14" rx="3" fill="#dcb977" />
    </svg>
  );
}
