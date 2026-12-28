import { HangingPage } from "@/components/shop/shop";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main>
      <HangingPage>{children}</HangingPage>
    </main>
  );
}
