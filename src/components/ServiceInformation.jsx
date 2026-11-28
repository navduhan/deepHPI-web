import { useState } from "react";
import { manuscriptCitation, serviceLimits } from "../content/siteContent";

export function ServiceLimits() {
  return (
    <section className="space-y-3">
      <div>
        <h2 id="service-limits-heading" className="text-lg font-bold text-[var(--ink)]">
          Submission Parameters &amp; Per-Job Thresholds
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Both all-vs-all screens and explicit two-column TSV lists evaluate up to 10,000 candidate pairs per job.
        </p>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="service-limits-heading"
        className="hpi-table-region"
      >
        <table className="hpi-table text-left text-sm">
          <thead>
            <tr className="text-sm font-semibold text-[var(--ink)]">
              <th className="px-4 py-3">Parameter</th>
              <th className="px-4 py-3">Limit</th>
              <th className="px-4 py-3">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {serviceLimits.map((limit) => (
              <tr key={limit.label}>
                <th scope="row" className="px-4 py-3 font-semibold text-[var(--ink)]">
                  {limit.label}
                </th>
                <td className="px-4 py-3 font-mono font-bold text-[var(--brand)]">
                  {limit.value}
                </td>
                <td className="px-4 py-3 text-[var(--muted)]">{limit.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ManuscriptCitation({ card = false }) {
  const [copied, setCopied] = useState(false);

  const copyBibtex = () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    void navigator.clipboard.writeText(manuscriptCitation.bibtex).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <section
      className={
        card
          ? "flex h-full flex-col justify-between rounded-2xl border border-[var(--line-strong)] bg-[var(--paper)] p-6"
          : "rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-6"
      }
    >
      <div className="space-y-2">
        <p className="sci-kicker">Primary Publication</p>
        <p className="text-[15px] leading-relaxed text-[var(--body)]">
          {manuscriptCitation.authors}{" "}
          <span className="font-bold text-[var(--ink)]">{manuscriptCitation.title}</span>{" "}
          <em>Briefings in Bioinformatics</em>. 2022;23(3):bbac125.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={copyBibtex}
          className="btn-outline !min-h-0 !px-3.5 !py-2 !text-sm"
        >
          {copied ? "✓ Copied BibTeX" : "Copy BibTeX"}
        </button>
        <a
          href={manuscriptCitation.doiUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-outline !min-h-0 !px-3.5 !py-2 !text-sm"
        >
          Article DOI ↗
        </a>
        <a
          href={manuscriptCitation.pubmedUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-outline !min-h-0 !px-3.5 !py-2 !text-sm"
        >
          PubMed ↗
        </a>
      </div>
    </section>
  );
}
