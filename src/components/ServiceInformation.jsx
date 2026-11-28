import { useState } from "react";
import { manuscriptCitation, serviceLimits } from "../content/siteContent";

export function ServiceLimits() {
  return (
    <section className="space-y-3">
      <div>
        <h2 id="service-limits-heading" className="text-lg font-bold text-[var(--ink)]">
          Submission Parameters &amp; Per-Job Thresholds
        </h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Both all-vs-all Cartesian screens and explicit two-column pairwise lists evaluate up to 10,000 candidate pairs per run.
        </p>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="service-limits-heading"
        className="hpi-table-region"
      >
        <table className="hpi-table text-left text-xs">
          <thead>
            <tr className="text-[11px] font-semibold text-[var(--ink)]">
              <th className="px-3.5 py-2.5">Parameter</th>
              <th className="px-3.5 py-2.5">Default Ceiling</th>
              <th className="px-3.5 py-2.5">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {serviceLimits.map((limit) => (
              <tr key={limit.label}>
                <th scope="row" className="px-3.5 py-2.5 font-medium text-[var(--ink)]">
                  {limit.label}
                </th>
                <td className="px-3.5 py-2.5 font-mono font-semibold text-[var(--brand)]">
                  {limit.value}
                </td>
                <td className="px-3.5 py-2.5 text-[var(--muted)]">{limit.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ManuscriptCitation({ compact = false }) {
  const [copied, setCopied] = useState(false);

  const copyBibtex = () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(manuscriptCitation.bibtex).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <section className="border-t border-[var(--line)] pt-6">
      <div className={compact ? "space-y-2" : "flex flex-col justify-between gap-4 lg:flex-row lg:items-baseline"}>
        <div className="max-w-4xl space-y-1">
          <p className="text-xs font-semibold text-[var(--muted)]">How to cite deepHPI</p>
          <p className="text-sm leading-relaxed text-[var(--body)]">
            {manuscriptCitation.authors}{" "}
            <span className="font-semibold text-[var(--ink)]">{manuscriptCitation.title}</span>{" "}
            <em>Briefings in Bioinformatics</em>. 2022;23(3):bbac125.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-4 text-xs font-medium">
          <a
            href={manuscriptCitation.doiUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[var(--brand)] underline underline-offset-2 hover:text-[var(--brand-dark)]"
          >
            DOI: {manuscriptCitation.doi} ↗
          </a>
          <a
            href={manuscriptCitation.pubmedUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[var(--brand)] underline underline-offset-2 hover:text-[var(--brand-dark)]"
          >
            PMID: {manuscriptCitation.pmid} ↗
          </a>
          <button
            type="button"
            onClick={copyBibtex}
            className="font-mono text-xs font-medium text-[var(--body)] underline underline-offset-2 hover:text-[var(--ink)]"
          >
            {copied ? "✓ BibTeX copied" : "Copy BibTeX"}
          </button>
        </div>
      </div>
    </section>
  );
}
