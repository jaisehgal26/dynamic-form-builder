import { Shop } from "@/components/shop/shop";
import { Spinner } from "@/components/ui/loading";

export default function DashboardLoading() {
  return (
    <Shop className="wall-boards grid min-h-dvh place-items-center">
      <Spinner size="md" />
    </Shop>
  );
}
