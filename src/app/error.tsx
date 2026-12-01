"use client";
import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(new Error("Page rendering failed"), {
      tags: { digest: error.digest ?? "unknown" },
    });
  }, [error.digest]);
  return (
    <div className="container empty-state" role="alert">
      <h1>A little pause, not the end.</h1>
      <p>We couldn’t load this page. Please try again shortly.</p>
      <button className="button button-primary" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
