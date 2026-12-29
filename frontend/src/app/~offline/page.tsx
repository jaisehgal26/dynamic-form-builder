import { HangingPage } from "@/components/shop/shop";
import { TryAgain } from "@/components/layout/try-again";
import { createPageMetadata } from "@/lib/seo";

/** The service worker shows this page at any address when there is no connection. */
export const metadata = createPageMetadata({
  title: "You’re offline",
  path: "/~offline",
  noIndex: true,
});

export default function OfflinePage() {
  return (
    <main>
      <HangingPage>
        <h1 className="display text-4xl">The press has stopped</h1>
        <p className="mt-3 mb-7 text-muted">
          You’re offline, and FormForge needs a connection to open your forms and
          answers. This page opens again by itself when you’re back.
        </p>
        <TryAgain />
      </HangingPage>
    </main>
  );
}
