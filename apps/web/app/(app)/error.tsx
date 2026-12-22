"use client";

import { errorMessage } from "@/lib/format";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <div role="alert">
      <h1>This page did not load</h1>
      <p className="lead">{errorMessage(error)}</p>
      <button className="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
