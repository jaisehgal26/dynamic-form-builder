"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal, ModalActions } from "@/components/ui/modal";
import { toast } from "@/lib/toast";

/** Deletes a form after its exact name is typed. */
export function DeleteFormModal({
  form,
  onClose,
  onDeleted,
}: {
  form: { id: string; title: string } | null;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const [confirmName, setConfirmName] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);

  React.useEffect(() => setConfirmName(""), [form?.id]);

  const matches = form !== null && confirmName.trim() === form.title.trim();

  const handleDelete = async () => {
    if (!form || !matches) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/forms/${form.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete form");
      toast.success("Form deleted");
      onDeleted(form.id);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete form");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      open={form !== null}
      onOpenChange={(open) => !open && onClose()}
      size="sm"
      title="Delete form?"
      description={
        <>
          This permanently deletes{" "}
          <strong className="font-medium text-ink">{form?.title}</strong> and all
          of its answers. This cannot be undone.
        </>
      }
    >
      <Field label={`Type ${form?.title} to confirm`}>
        <Input
          value={confirmName}
          onChange={(e) => setConfirmName(e.target.value)}
          placeholder={form?.title}
          autoComplete="off"
        />
      </Field>
      <ModalActions>
        <Button onClick={onClose} disabled={deleting}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleDelete}
          disabled={!matches}
          loading={deleting}
        >
          Delete form
        </Button>
      </ModalActions>
    </Modal>
  );
}
