"use client";

import { useEffect } from "react";
import { withBasePath } from "@/lib/base-path";

function isStaleChunkError(err: Error & { digest?: string }) {
  const msg = `${err?.name || ""} ${err?.message || ""}`;
  return /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed|not find module/i.test(
    msg,
  );
}

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (!isStaleChunkError(error)) return;
    try {
      const guardKey = `deephpi_chunk_reload_${window.location.pathname}`;
      const lastReload = Number(sessionStorage.getItem(guardKey) || "0");
      if (Date.now() - lastReload > 15_000) {
        sessionStorage.setItem(guardKey, String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <section className="space-y-4 rounded-2xl border border-[var(--line-strong)] bg-[var(--paper)] p-6 sm:p-8">
        <p className="sci-kicker">Application Recovery</p>
        <h1 className="font-display text-2xl font-bold text-[var(--ink)]">
          Interface update detected — reload required
        </h1>
        <p className="text-[15px] leading-relaxed text-[var(--body)]">
          A newer release of deepHPI was deployed while this browser tab remained open, or a
          temporary network interruption occurred during navigation. Reloading fetches the current
          application cleanly.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary"
          >
            Reload Page
          </button>
          <button type="button" onClick={() => reset()} className="btn-outline">
            Try Again
          </button>
          <a href={withBasePath("/submit")} className="btn-outline">
            Predict PPI →
          </a>
        </div>
      </section>
    </div>
  );
}
