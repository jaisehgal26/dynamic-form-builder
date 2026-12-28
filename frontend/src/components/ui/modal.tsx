"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";

interface LayerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

function useDialog(open: boolean) {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return ref;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  size = "md",
  className,
  children,
}: LayerProps & { size?: "xs" | "sm" | "md" | "lg" }) {
  const ref = useDialog(open);
  const id = React.useId();
  return (
    <dialog
      ref={ref}
      className={cn("modal", size, className)}
      closedby="any"
      aria-labelledby={id}
      onClose={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      {open && (
        <div className="grid gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="modal-title" id={id}>
                {title}
              </h2>
              {description && (
                <p className="mt-1.5 text-sm text-muted">{description}</p>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon
              className="-mt-1 -mr-2"
              aria-label="Close"
              onClick={() => onOpenChange(false)}
            >
              <X />
            </Button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function ModalActions({ children }: { children: React.ReactNode }) {
  return <div className="modal-actions mt-1!">{children}</div>;
}

/** A panel that slides in from the left, for menus on small screens. */
export function Drawer({
  open,
  onOpenChange,
  title,
  className,
  children,
}: Omit<LayerProps, "description">) {
  const ref = useDialog(open);
  return (
    <dialog
      ref={ref}
      className={cn("drawer left sm", className)}
      closedby="any"
      aria-label={title}
      onClose={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      {open && children}
    </dialog>
  );
}

interface ConfirmModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  confirmText: string;
  loading?: boolean;
  onConfirm: () => void;
}

/** Asks before something that cannot be undone. */
export function ConfirmModal({
  open,
  onOpenChange,
  title,
  description,
  confirmText,
  loading,
  onConfirm,
}: ConfirmModalProps) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      size="sm"
    >
      <ModalActions>
        <Button onClick={() => onOpenChange(false)} disabled={loading}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>
          {confirmText}
        </Button>
      </ModalActions>
    </Modal>
  );
}
