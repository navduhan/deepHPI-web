import { useEffect, useMemo, useRef, useState } from "react";

function exportTable(rows, delimiter, filename, mime) {
  const header = [
    "Row",
    "Host Protein",
    "Host Hit",
    "Host Description",
    "Host Organism",
    "Host GO",
    "Host Sequence",
    "Pathogen Protein",
    "Pathogen Hit",
    "Pathogen Description",
    "Pathogen Organism",
    "Pathogen GO",
    "Pathogen Sequence",
    "Confidence Score",
  ];
  const formatRow = (values) =>
    delimiter === ","
      ? values.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(",")
      : values.map((v) => String(v ?? "")).join("\t");

  const body = rows.map((row) =>
    formatRow([
      row.Row,
      row["Host Protein"],
      row["Host Hit"] || "",
      row["Host Description"] || "",
      row["Host Organism"] || "",
      row["Host GO"] || "",
      row["Host Sequence"],
      row["Pathogen Protein"],
      row["Pathogen Hit"] || "",
      row["Pathogen Description"] || "",
      row["Pathogen Organism"] || "",
      row["Pathogen GO"] || "",
      row["Pathogen Sequence"],
      row["Confidence Score"],
    ]),
  );
  const blob = new Blob([[formatRow(header), ...body].join("\n")], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function ResultsTable({ rows }) {
  const [activeRow, setActiveRow] = useState(null);
  const [query, setQuery] = useState("");
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);

  const sortedRows = useMemo(
    () =>
      [...rows].sort(
        (left, right) =>
          Number(right["Confidence Score"] || 0) - Number(left["Confidence Score"] || 0),
      ),
    [rows],
  );

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedRows;
    return sortedRows.filter((row) =>
      [
        row["Host Protein"],
        row["Host Hit"],
        row["Host GO"],
        row["Pathogen Protein"],
        row["Pathogen Hit"],
        row["Pathogen GO"],
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [query, sortedRows]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (activeRow && !dlg.open) {
      dlg.showModal();
    } else if (!activeRow && dlg.open) {
      dlg.close();
      dlg.returnValue = "";
    }
  }, [activeRow]);

  const closeViewer = () => {
    const dlg = dialogRef.current;
    if (dlg?.open) {
      dlg.close();
      dlg.returnValue = "";
    }
    setActiveRow(null);
  };

  const isOutsideDialog = (event) => {
    const dlg = dialogRef.current;
    if (!dlg) return false;
    const rect = dlg.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const handlePointerDown = (event) => {
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) return;
    pressedOutsideRef.current = isOutsideDialog(event);
  };

  const handlePointerUp = (event) => {
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) return;
    if (pressedOutsideRef.current && isOutsideDialog(event)) {
      closeViewer();
    }
    pressedOutsideRef.current = false;
  };

  const goPreview = (value) => {
    if (!value) return "—";
    const terms = value
      .split(";")
      .map((term) => term.trim())
      .filter(Boolean);
    return terms.length <= 2 ? terms.join("; ") : `${terms.slice(0, 2).join("; ")} (+${terms.length - 2})`;
  };

  if (!sortedRows.length) {
    return (
      <div className="rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-6">
        <h3 className="text-base font-bold text-[var(--ink)]">
          No candidate pairs crossed the positive interaction threshold (P ≥ 0.50)
        </h3>
        <p className="mt-1.5 max-w-2xl text-sm text-[var(--muted)]">
          All submitted host–pathogen pairs were evaluated cleanly, and none exceeded the 0.50
          probability cutoff under the selected kingdom model and descriptor profile.
        </p>
      </div>
    );
  }

  return (
    <>
      <section className="space-y-3.5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 id="deephpi-results-heading" className="text-lg font-bold text-[var(--ink)]">
            Predicted host–pathogen pairs ({filteredRows.length.toLocaleString()} of{" "}
            {sortedRows.length.toLocaleString()})
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <search>
              <label htmlFor="results-filter" className="visually-hidden">
                Filter predicted pairs by protein ID, SwissProt hit, or GO term
              </label>
              <input
                id="results-filter"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Filter protein, SwissProt, GO…"
                className="hpi-field !w-64 !px-3.5 !py-2 text-sm"
              />
            </search>
            <button
              type="button"
              onClick={() =>
                exportTable(sortedRows, "\t", "DeepHPI-results.tsv", "text/tab-separated-values")
              }
              className="btn-primary !min-h-0 !px-3.5 !py-2 !text-sm"
            >
              Download TSV
            </button>
            <button
              type="button"
              onClick={() =>
                exportTable(sortedRows, ",", "DeepHPI-results.csv", "text/csv;charset=utf-8")
              }
              className="btn-outline !min-h-0 !px-3.5 !py-2 !text-sm"
            >
              CSV
            </button>
          </div>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="deephpi-results-heading"
          className="hpi-table-region"
        >
          <table className="hpi-table hpi-table-responsive text-left text-sm">
            <thead>
              <tr className="text-sm font-semibold text-[var(--ink)]">
                <th className="px-4 py-3">Host Protein</th>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Host SwissProt</th>
                <th className="px-4 py-3">Host GO</th>
                <th className="px-4 py-3">Pathogen Protein</th>
                <th className="px-4 py-3">Pathogen SwissProt</th>
                <th className="px-4 py-3">Pathogen GO</th>
                <th className="px-4 py-3">Probability</th>
                <th className="px-4 py-3 text-right">Sequences</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filteredRows.map((row, index) => {
                const score = Number(row["Confidence Score"] || 0);
                return (
                  <tr key={`${row["Host Protein"]}-${row["Pathogen Protein"]}-${index}`}>
                    <th scope="row" className="px-4 py-3 font-mono font-semibold text-[var(--host)]">
                      {row["Host Protein"]}
                    </th>
                    <td data-label="Rank" className="px-4 py-3 font-mono text-[var(--muted)]">
                      {index + 1}
                    </td>
                    <td data-label="Host SwissProt" className="px-4 py-3 font-mono">
                      {row["Host Hit"] && row["Host Hit"] !== "no hit" ? (
                        <a
                          href={`https://www.uniprot.org/uniprotkb/${encodeURIComponent(row["Host Hit"])}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-[var(--host)] underline underline-offset-2"
                        >
                          {row["Host Hit"]}
                        </a>
                      ) : (
                        <span className="text-[var(--muted)]">—</span>
                      )}
                    </td>
                    <td
                      data-label="Host GO"
                      className="max-w-[14rem] truncate px-4 py-3 text-[var(--muted)]"
                      title={row["Host GO"] || ""}
                    >
                      {goPreview(row["Host GO"])}
                    </td>
                    <td
                      data-label="Pathogen Protein"
                      className="px-4 py-3 font-mono font-semibold text-[var(--pathogen)]"
                    >
                      {row["Pathogen Protein"]}
                    </td>
                    <td data-label="Pathogen SwissProt" className="px-4 py-3 font-mono">
                      {row["Pathogen Hit"] && row["Pathogen Hit"] !== "no hit" ? (
                        <a
                          href={`https://www.uniprot.org/uniprotkb/${encodeURIComponent(row["Pathogen Hit"])}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-[var(--pathogen)] underline underline-offset-2"
                        >
                          {row["Pathogen Hit"]}
                        </a>
                      ) : (
                        <span className="text-[var(--muted)]">—</span>
                      )}
                    </td>
                    <td
                      data-label="Pathogen GO"
                      className="max-w-[14rem] truncate px-4 py-3 text-[var(--muted)]"
                      title={row["Pathogen GO"] || ""}
                    >
                      {goPreview(row["Pathogen GO"])}
                    </td>
                    <td data-label="Probability" className="px-4 py-3 font-mono font-bold text-[var(--ink)]">
                      {score.toFixed(4)}
                    </td>
                    <td data-label="Sequences" className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setActiveRow(row)}
                        className="rounded-lg border border-[var(--line-strong)] bg-[var(--subtle)] px-3 py-1 text-sm font-semibold text-[var(--host)] transition hover:border-[var(--host)]"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="deephpi-seq-modal-title"
        onClose={() => setActiveRow(null)}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        {activeRow ? (
          <div className="p-6">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
              <div>
                <p className="sci-kicker">Pairwise Sequence &amp; SwissProt Homology</p>
                <h1 id="deephpi-seq-modal-title" className="mt-0.5 font-mono text-base font-bold text-[var(--ink)]">
                  <span className="text-[var(--host)]">{activeRow["Host Protein"]}</span>
                  <span className="mx-2 text-[var(--muted)]">×</span>
                  <span className="text-[var(--pathogen)]">{activeRow["Pathogen Protein"]}</span>
                </h1>
              </div>
              <form method="dialog">
                <button
                  type="submit"
                  onClick={closeViewer}
                  className="btn-outline !min-h-0 !px-3.5 !py-1.5 !text-sm"
                >
                  Close
                </button>
              </form>
            </div>

            <div className="mt-5 grid gap-6 text-sm lg:grid-cols-2">
              <div className="space-y-2">
                <p className="font-bold text-[var(--host)]">Host Target</p>
                <p className="font-semibold text-[var(--ink)]">
                  SwissProt: {activeRow["Host Hit"] || "no hit"}
                </p>
                {activeRow["Host Description"] ? (
                  <p className="text-[var(--body)]">{activeRow["Host Description"]}</p>
                ) : null}
                {activeRow["Host Organism"] ? (
                  <p className="italic text-[var(--muted)]">{activeRow["Host Organism"]}</p>
                ) : null}
                {activeRow["Host GO"] ? (
                  <p className="break-all font-mono text-sm text-[var(--muted)]">
                    {activeRow["Host GO"]}
                  </p>
                ) : null}
                <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-[var(--line-strong)] bg-[var(--subtle)] p-3.5 font-mono text-sm leading-6 text-[var(--ink)]">
                  {activeRow["Host Sequence"]}
                </pre>
              </div>

              <div className="space-y-2 lg:border-l lg:border-[var(--line)] lg:pl-6">
                <p className="font-bold text-[var(--pathogen)]">Pathogen Protein</p>
                <p className="font-semibold text-[var(--ink)]">
                  SwissProt: {activeRow["Pathogen Hit"] || "no hit"}
                </p>
                {activeRow["Pathogen Description"] ? (
                  <p className="text-[var(--body)]">{activeRow["Pathogen Description"]}</p>
                ) : null}
                {activeRow["Pathogen Organism"] ? (
                  <p className="italic text-[var(--muted)]">{activeRow["Pathogen Organism"]}</p>
                ) : null}
                {activeRow["Pathogen GO"] ? (
                  <p className="break-all font-mono text-sm text-[var(--muted)]">
                    {activeRow["Pathogen GO"]}
                  </p>
                ) : null}
                <pre className="max-h-52 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-[var(--line-strong)] bg-[var(--subtle)] p-3.5 font-mono text-sm leading-6 text-[var(--ink)]">
                  {activeRow["Pathogen Sequence"]}
                </pre>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
