import { Clock } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";

const SCREENS = {
  expired: {
    title: "This form has expired",
    message:
      "The form is no longer accepting responses. Please reach out to the owner if you need help.",
  },
  limit_reached: {
    title: "Submissions are closed",
    message:
      "This form has reached its submission limit and is no longer accepting responses.",
  },
};

interface ClosedScreenProps {
  message?: string;
  variant: keyof typeof SCREENS;
}

export function ClosedScreen({ message, variant }: ClosedScreenProps) {
  return (
    <div className="card">
      <EmptyState
        heading="h1"
        icon={Clock}
        title={SCREENS[variant].title}
        description={message || SCREENS[variant].message}
      />
    </div>
  );
}
