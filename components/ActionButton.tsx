"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/format";

/** Runs one server action, and shows the reason when it is refused. */
export function ActionButton({
  label,
  description,
  plain = false,
  onAction,
}: {
  label: string;
  /** Tells screen readers which row this button acts on. */
  description: string;
  plain?: boolean;
  onAction: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="action">
      <button
        className={plain ? "button plain" : "button"}
        aria-label={`${label}: ${description}`}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await onAction();
          } catch (cause) {
            setError(errorMessage(cause));
          }
          setBusy(false);
        }}
      >
        {label}
      </button>
      {error && (
        <span className="error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
