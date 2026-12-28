"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "@/lib/toast";
import { Button } from "./button";

export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <Button icon onClick={handleCopy} aria-label="Copy">
      {copied ? <Check /> : <Copy />}
    </Button>
  );
}
