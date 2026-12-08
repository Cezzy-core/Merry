"use client";

import { useState } from "react";

export function CopyButton({ value, label = "Copy link" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setCopyError("");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
      setCopyError("Copy didn't work. Select the link and copy it manually.");
    }
  }

  return (
    <span className="copy-control">
      <button className="button button-outline copy-button" type="button" onClick={copy}>
        {copied ? "Copied!" : label}
      </button>
      {copyError && <span className="copy-error" role="status">{copyError}</span>}
    </span>
  );
}
