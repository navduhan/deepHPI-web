import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  demoByModel,
  featureOptions,
  modelOptions,
  serviceLimits,
} from "../content/siteContent";
import { api } from "../lib/api";
import { withBasePath } from "../lib/base-path";
import TurnstileWidget from "./TurnstileWidget";

const ACCESSION_EXAMPLES = {
  host: { uniprot: "P04637", ncbi: "NP_006248.1" },
  pathogen: { uniprot: "P0DTC2", ncbi: "NP_705926.1" },
};

const INPUT_METHODS = [
  { id: "paste", title: "Paste FASTA", subtitle: "FASTA sequences" },
  { id: "upload", title: "Upload File", subtitle: ".fasta, .fa, .txt" },
  { id: "accession", title: "Accession IDs", subtitle: "UniProt or NCBI IDs" },
];

function MethodIcon({ id }) {
  if (id === "paste") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="shrink-0" aria-hidden="true">
        <rect x="3" y="2.5" width="10" height="11" rx="2" />
        <path d="M5.5 6h5M5.5 9h5M5.5 12h3" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "upload") {
    return (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="shrink-0" aria-hidden="true">
        <path d="M8 10.5V3m0 0L5.2 5.8M8 3l2.8 2.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M2.5 11v1.5a1.5 1.5 0 0 0 1.5 1.5h8a1.5 1.5 0 0 0 1.5-1.5V11" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="shrink-0" aria-hidden="true">
      <circle cx="7" cy="7" r="4.2" />
      <path d="M10.2 10.2 13.5 13.5" strokeLinecap="round" />
    </svg>
  );
}

function countFastaStats(text) {
  let records = 0;
  let residues = 0;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith(">")) {
      records += 1;
    } else {
      residues += line.replace(/\s+/g, "").length;
    }
  }
  return { records, residues };
}

function readLocalFile(file, onLoad) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => onLoad(String(reader.result || ""), file.name);
  reader.readAsText(file);
}

function SequencePane({
  pole,
  title,
  inputId,
  accessionId,
  seqType,
  onSeqTypeChange,
  value,
  onChange,
  onFileOrFetchLoad,
  onLoadSample,
  activeModelTag,
  stats,
}) {
  const [inputMethod, setInputMethod] = useState("paste");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [database, setDatabase] = useState("uniprot");
  const [accessions, setAccessions] = useState("");
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const fileInputRef = useRef(null);

  const isPathogen = pole === "pathogen";
  const accentText = isPathogen ? "text-[var(--pathogen)]" : "text-[var(--host)]";
  const accentBorder = isPathogen ? "border-[var(--pathogen)]" : "border-[var(--host)]";
  const accentBgSoft = isPathogen ? "bg-[var(--pathogen-soft)]" : "bg-[var(--host-soft)]";
  const accentSolid = isPathogen ? "bg-[var(--pathogen)]" : "bg-[var(--host)]";
  const sampleAccession = ACCESSION_EXAMPLES[pole][database];

  const fetchAccessions = async (overrideId) => {
    const target = typeof overrideId === "string" ? overrideId : accessions;
    if (!target.trim() || fetching) return;
    setFetching(true);
    setFetchError("");
    try {
      const response = await api.fetchAccessions(target, database);
      onFileOrFetchLoad(response.fasta);
      if (typeof overrideId === "string") setAccessions(overrideId);
    } catch (err) {
      setFetchError(err.message);
    } finally {
      setFetching(false);
    }
  };

  return (
    <section className="flex flex-col space-y-4 rounded-2xl border border-[var(--line-strong)] bg-[var(--paper)] p-5 sm:p-6">
      {/* Pane Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3.5">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`h-3 w-3 rounded-full ${accentSolid}`}
          />
          <h3 className={`font-display text-lg font-bold ${accentText}`}>{title}</h3>
        </div>
        <span className="rounded-lg border border-[var(--line-strong)] bg-[var(--subtle)] px-2.5 py-1 font-mono text-sm font-semibold text-[var(--ink)]">
          {stats.records.toLocaleString()} seqs · {stats.residues.toLocaleString()}{" "}
          {seqType === "protein" ? "aa" : "nt"}
        </span>
      </div>

      {/* Sequence Type Radio Cards */}
      <fieldset>
        <legend className="mb-2 text-sm font-bold text-[var(--ink)]">Sequence Type</legend>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {[
            ["protein", "Protein (AA)"],
            ["nucleotide", "Nucleotide (DNA / RNA)"],
          ].map(([val, optLabel]) => {
            const selected = seqType === val;
            return (
              <label
                key={val}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-[15px] font-bold transition ${
                  selected
                    ? `${accentBorder} ${accentBgSoft} text-[var(--ink)]`
                    : "border-[var(--line-strong)] bg-[var(--paper)] text-[var(--body)] hover:border-[var(--field-border)] hover:bg-[var(--subtle)]"
                }`}
              >
                <input
                  type="radio"
                  name={`${pole}-seq-type`}
                  value={val}
                  checked={selected}
                  onChange={() => {
                    onSeqTypeChange(val);
                    if (val === "nucleotide" && inputMethod === "accession") {
                      setInputMethod("paste");
                    }
                  }}
                  className="h-4 w-4 shrink-0"
                />
                <span className="whitespace-nowrap">{optLabel}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* 3-Card Single-Line Input Method Selector (role="tablist") */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-[var(--ink)]">Input Method</span>
          <button
            type="button"
            onClick={() => {
              setInputMethod("paste");
              onLoadSample();
            }}
            className="text-sm font-semibold text-[var(--brand)] underline underline-offset-2 hover:text-[var(--brand-dark)]"
          >
            Load {activeModelTag} sample
          </button>
        </div>

        <div
          role="tablist"
          aria-label={`${title} input method`}
          className="grid grid-cols-1 gap-2 sm:grid-cols-3"
        >
          {INPUT_METHODS.map((method) => {
            const selected = inputMethod === method.id;
            return (
              <button
                key={method.id}
                id={`${pole}-method-tab-${method.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setInputMethod(method.id);
                  if (method.id === "accession" && seqType !== "protein") {
                    onSeqTypeChange("protein");
                  }
                }}
                className={`flex min-w-0 flex-col items-start rounded-xl border-2 px-2.5 py-2.5 text-left transition ${
                  selected
                    ? `${accentBorder} ${accentBgSoft} text-[var(--ink)]`
                    : "border-[var(--line-strong)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--field-border)] hover:bg-[var(--subtle)]"
                }`}
              >
                <span className="flex w-full items-center gap-1.5 whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                      selected
                        ? `${accentBorder} bg-white`
                        : "border-[var(--field-border)] bg-white"
                    }`}
                  >
                    {selected ? (
                      <span className={`h-2 w-2 rounded-full ${accentSolid}`} />
                    ) : null}
                  </span>
                  <MethodIcon id={method.id} />
                  <span className="whitespace-nowrap text-[14px] font-bold leading-tight text-[var(--ink)]">
                    {method.title}
                  </span>
                </span>
                <span className="mt-1 block w-full truncate whitespace-nowrap text-[13px] font-medium leading-tight text-[var(--muted)]">
                  {method.subtitle}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab Panel: Paste FASTA */}
        {inputMethod === "paste" ? (
          <div
            role="tabpanel"
            aria-labelledby={`${pole}-method-tab-paste`}
            className="space-y-2"
          >
            <label htmlFor={inputId} className="block text-sm font-semibold text-[var(--body)]">
              {seqType === "nucleotide"
                ? "Paste nucleotide FASTA records (DNA / RNA)"
                : "Paste amino acid FASTA records"}
            </label>
            <textarea
              id={inputId}
              name={`${pole}Input`}
              rows={9}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={
                seqType === "nucleotide"
                  ? `>${pole}_transcript_1\nATGGCCAGCAACAACCAGCCGCCGCAGAAGGAC...`
                  : `>${pole}_protein_1\nMASNNQPPQKDTQPGKEHVMNPIPQFTSPDY...`
              }
              className={`hpi-field resize-y font-mono text-sm leading-6 ${
                isPathogen ? "hpi-field-pathogen" : "hpi-field-host"
              }`}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--muted)]">
              <span>
                {seqType === "protein"
                  ? "Minimum 30 standard amino acids per protein"
                  : "Translated automatically via TransDecoder.LongOrfs"}
              </span>
              <span className="font-mono font-semibold">≤500 seqs</span>
            </div>
          </div>
        ) : null}

        {/* Tab Panel: Upload File */}
        {inputMethod === "upload" ? (
          <div
            role="tabpanel"
            aria-labelledby={`${pole}-method-tab-upload`}
            className="space-y-3"
          >
            <div className="rounded-xl border-2 border-dashed border-[var(--line-strong)] bg-[var(--subtle)] p-5 text-center">
              <p className="text-[15px] font-bold text-[var(--ink)]">
                Select a local FASTA file for {title.toLowerCase()}
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Accepted formats: <code className="font-mono">.fasta, .fa, .faa, .fna, .txt</code> (up to 500 records)
              </p>
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-outline !min-h-0 !px-4 !py-2 !text-sm"
                >
                  Choose FASTA File
                </button>
                {uploadedFileName ? (
                  <span className="rounded-lg border border-[var(--line-strong)] bg-white px-3 py-1.5 font-mono text-sm font-semibold text-[var(--ink)]">
                    {uploadedFileName}
                  </span>
                ) : null}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                name={`${pole}File`}
                accept=".fa,.faa,.fasta,.fna,.txt"
                className="visually-hidden"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  readLocalFile(chosen, (content, fname) => {
                    setUploadedFileName(fname || "");
                    onChange(content);
                  });
                  e.target.value = "";
                }}
              />
            </div>

            {value.trim() ? (
              <div className="space-y-1.5">
                <label htmlFor={inputId} className="block text-sm font-bold text-[var(--ink)]">
                  Loaded FASTA Preview ({stats.records} seqs)
                </label>
                <textarea
                  id={inputId}
                  name={`${pole}Input`}
                  rows={6}
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`hpi-field resize-y font-mono text-sm leading-6 ${
                    isPathogen ? "hpi-field-pathogen" : "hpi-field-host"
                  }`}
                />
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Tab Panel: Accession IDs */}
        {inputMethod === "accession" ? (
          <div
            role="tabpanel"
            aria-labelledby={`${pole}-method-tab-accession`}
            className="space-y-3.5 rounded-xl border border-[var(--line-strong)] bg-[var(--subtle)] p-4"
          >
            <fieldset>
              <legend className="mb-2 text-sm font-bold text-[var(--ink)]">
                Protein Database
              </legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  ["uniprot", "UniProtKB"],
                  ["ncbi", "NCBI Protein"],
                ].map(([dbVal, dbLabel]) => {
                  const selected = database === dbVal;
                  return (
                    <label
                      key={dbVal}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3.5 py-2 text-[15px] font-bold transition ${
                        selected
                          ? `${accentBorder} bg-white text-[var(--ink)]`
                          : "border-[var(--line-strong)] bg-white/80 text-[var(--body)] hover:border-[var(--field-border)]"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`${pole}-db`}
                        value={dbVal}
                        checked={selected}
                        onChange={() => setDatabase(dbVal)}
                        className="h-4 w-4 shrink-0"
                      />
                      <span className="whitespace-nowrap">{dbLabel}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor={accessionId} className="text-sm font-bold text-[var(--ink)]">
                  Accession IDs (comma or newline separated, ≤100)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setAccessions(sampleAccession);
                    if (fetchError) setFetchError("");
                  }}
                  className="font-mono text-sm font-semibold text-[var(--brand)] underline underline-offset-2 hover:text-[var(--brand-dark)]"
                >
                  Load sample ID ({sampleAccession})
                </button>
              </div>

              <textarea
                id={accessionId}
                name={`${pole}Accessions`}
                rows={2}
                value={accessions}
                onChange={(e) => {
                  setAccessions(e.target.value);
                  if (fetchError) setFetchError("");
                }}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={`e.g. ${sampleAccession}`}
                className="hpi-field resize-y font-mono text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={fetching || !accessions.trim()}
                onClick={() => void fetchAccessions()}
                className={isPathogen ? "btn-pathogen !min-h-0 !py-2 !text-sm" : "btn-host !min-h-0 !py-2 !text-sm"}
              >
                {fetching ? "Fetching FASTA…" : "Fetch & Preview FASTA"}
              </button>
              <span className="text-sm text-[var(--muted)]">
                Retrieves verified protein FASTA records
              </span>
            </div>

            {fetchError ? (
              <p className="rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-sm font-medium text-[var(--danger)]">
                {fetchError}
              </p>
            ) : null}

            {value.trim() ? (
              <div className="space-y-1.5 pt-1">
                <label htmlFor={inputId} className="block text-sm font-bold text-[var(--ink)]">
                  Fetched FASTA Preview ({stats.records} seqs)
                </label>
                <textarea
                  id={inputId}
                  name={`${pole}Input`}
                  rows={5}
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`hpi-field resize-y font-mono text-sm leading-6 ${
                    isPathogen ? "hpi-field-pathogen" : "hpi-field-host"
                  }`}
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function SubmissionWorkspace({ navigate, initialModel = null, initialDemo = false }) {
  const [hostInput, setHostInput] = useState("");
  const [pathogenInput, setPathogenInput] = useState("");
  const [pairwiseInput, setPairwiseInput] = useState("");
  const [hostInputType, setHostInputType] = useState("protein");
  const [pathogenInputType, setPathogenInputType] = useState("protein");
  const [model, setModel] = useState("PP");
  const [feature, setFeature] = useState("best");
  const [loadedDemoModel, setLoadedDemoModel] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [securityConfig, setSecurityConfig] = useState({
    loaded: false,
    required: false,
    siteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "",
  });

  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);
  const errorRef = useRef(null);

  const loadDemoFor = useCallback((targetModel) => {
    const chosen = targetModel || "PP";
    const demo = demoByModel[chosen];
    if (!demo) return;
    setModel(chosen);
    setHostInput(demo.host);
    setPathogenInput(demo.pathogen);
    setHostInputType("protein");
    setPathogenInputType("protein");
    setPairwiseInput("");
    setLoadedDemoModel(chosen);
    setError("");
  }, []);

  useEffect(() => {
    const validModel =
      initialModel && modelOptions.some((m) => m.id === initialModel) ? initialModel : null;
    if (validModel && initialDemo) {
      loadDemoFor(validModel);
    } else if (validModel) {
      setModel(validModel);
    } else if (initialDemo) {
      loadDemoFor("PP");
    }
  }, [initialDemo, initialModel, loadDemoFor]);

  useEffect(() => {
    let active = true;
    fetch(withBasePath("/api/security-config"), { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!active || !cfg) return;
        setSecurityConfig({
          loaded: true,
          required: cfg.turnstileRequired === true,
          siteKey:
            typeof cfg.turnstileSiteKey === "string"
              ? cfg.turnstileSiteKey
              : process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "",
        });
      })
      .catch(() => {
        if (active) {
          setSecurityConfig((prev) => ({ ...prev, loaded: true }));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const hostStats = useMemo(() => countFastaStats(hostInput), [hostInput]);
  const pathogenStats = useMemo(() => countFastaStats(pathogenInput), [pathogenInput]);
  const pairwiseCount = useMemo(
    () =>
      pairwiseInput
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean).length,
    [pairwiseInput],
  );

  const cartesianPairs = hostStats.records * pathogenStats.records;
  const candidatePairs = pairwiseCount > 0 ? pairwiseCount : cartesianPairs;
  const activeModel = modelOptions.find((m) => m.id === model) || modelOptions[0];
  const activeFeature = featureOptions.find((f) => f.id === feature) || featureOptions[0];

  const openGuideModal = () => {
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) {
      dlg.showModal();
    }
  };

  const closeGuideModal = () => {
    const dlg = dialogRef.current;
    if (dlg?.open) {
      dlg.close();
      dlg.returnValue = "";
    }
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

  const handleDialogPointerDown = (event) => {
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      return;
    }
    pressedOutsideRef.current = isOutsideDialog(event);
  };

  const handleDialogPointerUp = (event) => {
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) {
      return;
    }
    if (pressedOutsideRef.current && isOutsideDialog(event)) {
      closeGuideModal();
    }
    pressedOutsideRef.current = false;
  };

  const focusError = (msg) => {
    setError(msg);
    requestAnimationFrame(() => errorRef.current?.focus());
  };

  const changeModel = (nextModel) => {
    if (loadedDemoModel && loadedDemoModel !== nextModel) {
      setHostInput("");
      setPathogenInput("");
      setPairwiseInput("");
      setLoadedDemoModel(null);
    }
    setModel(nextModel);
  };

  const clearForm = () => {
    setHostInput("");
    setPathogenInput("");
    setPairwiseInput("");
    setError("");
    setHostInputType("protein");
    setPathogenInputType("protein");
    setLoadedDemoModel(null);
    setTurnstileToken("");
    setTurnstileResetKey((v) => v + 1);
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError("");

    if (!hostInput.trim().startsWith(">") || !pathogenInput.trim().startsWith(">")) {
      focusError(
        "Provide valid FASTA records beginning with '>' for both Host and Pathogen sequences (or load an example pair above).",
      );
      return;
    }
    if (!pairwiseCount && cartesianPairs > 10000) {
      focusError(
        `The all-vs-all screen (${cartesianPairs.toLocaleString()} pairs) exceeds the 10,000-pair limit. Submit fewer sequences or specify a tab-separated pairwise list.`,
      );
      return;
    }
    if (securityConfig.required && securityConfig.siteKey && !turnstileToken) {
      focusError("Complete the submission verification check before starting the prediction.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.submitJob({
        hostInput,
        pathogenInput,
        pairwiseInput,
        model,
        feature,
        hostInputType,
        pathogenInputType,
        turnstileToken,
      });
      navigate(`/results/${response.jobId}`);
    } catch (submissionError) {
      focusError(submissionError.message);
      setTurnstileToken("");
      setTurnstileResetKey((v) => v + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Clean Page Header */}
      <header className="flex flex-col justify-between gap-3 border-b border-[var(--line)] pb-5 lg:flex-row lg:items-end">
        <div>
          <p className="sci-kicker">Interaction Prediction Workspace</p>
          <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
            Predict Host–Pathogen Protein Interactions
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-sm font-medium text-[var(--muted)]">
            ≤500 host × ≤500 pathogen · ≤10,000 pairs/job
          </span>
          <button
            type="button"
            onClick={openGuideModal}
            className="btn-outline !min-h-0 !px-3.5 !py-2 !text-sm"
          >
            Model &amp; Input Guide
          </button>
        </div>
      </header>

      {error ? (
        <div
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3.5 text-sm font-semibold text-[var(--danger)] outline-none"
        >
          {error}
        </div>
      ) : null}

      <form method="post" onSubmit={onSubmit} noValidate className="space-y-7">
        {/* Step 01: Model & Feature Profile */}
        <section className="space-y-6 rounded-2xl border border-[var(--line-strong)] bg-[var(--paper)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-3.5">
            <div className="flex items-center gap-2.5">
              <span className="rounded-lg bg-[var(--brand)] px-2.5 py-0.5 font-mono text-sm font-bold text-white">
                01
              </span>
              <h2 className="font-display text-lg font-bold text-[var(--ink)] sm:text-xl">
                Model &amp; Feature Profile
              </h2>
            </div>
            <span className="text-sm text-[var(--muted)]">{activeModel.note}</span>
          </div>

          {/* 4 Biological Kingdom Model Radio Cards */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-bold text-[var(--ink)]">
              Biological Kingdom Model
            </legend>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {modelOptions.map((opt) => {
                const selected = model === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer flex-col justify-between gap-2 rounded-xl border-2 p-3.5 transition ${
                      selected
                        ? "border-[var(--brand)] bg-[var(--brand-soft)]"
                        : "border-[var(--line-strong)] bg-[var(--paper)] hover:border-[var(--field-border)] hover:bg-[var(--subtle)]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="radio"
                        name="model-family"
                        value={opt.id}
                        checked={selected}
                        onChange={() => changeModel(opt.id)}
                        className="h-4 w-4 shrink-0"
                      />
                      <span className="whitespace-nowrap text-[15px] font-bold text-[var(--ink)] sm:text-base">
                        {opt.label}
                      </span>
                    </span>
                    <span className="inline-flex w-fit items-center whitespace-nowrap rounded-md border border-[var(--line-strong)] bg-white px-2.5 py-0.5 font-mono text-sm font-semibold text-[var(--muted)]">
                      {opt.tag} · {opt.compactDims}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* 2 Feature Extraction Profile Radio Cards */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-bold text-[var(--ink)]">
              Feature Extraction Profile
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {featureOptions.map((opt) => {
                const selected = feature === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer flex-col justify-between gap-1.5 rounded-xl border-2 p-3.5 transition ${
                      selected
                        ? "border-[var(--brand)] bg-[var(--brand-soft)]"
                        : "border-[var(--line-strong)] bg-[var(--paper)] hover:border-[var(--field-border)] hover:bg-[var(--subtle)]"
                    }`}
                  >
                    <span className="flex flex-wrap items-center gap-2.5">
                      <input
                        type="radio"
                        name="prediction-mode"
                        value={opt.id}
                        checked={selected}
                        onChange={() => setFeature(opt.id)}
                        className="h-4 w-4 shrink-0"
                      />
                      <span className="text-[15px] font-bold text-[var(--ink)] sm:text-base">
                        {opt.label}
                      </span>
                      {opt.id === "best" ? (
                        <span className="rounded-md bg-[var(--brand)] px-2 py-0.5 text-sm font-semibold text-white">
                          Recommended
                        </span>
                      ) : null}
                    </span>
                    <span className="text-sm text-[var(--muted)]">{opt.note}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Prominent Sample Loader Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line-strong)] bg-[var(--subtle)] px-4 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => loadDemoFor(model)}
                className="btn-outline !min-h-0 !border-[var(--brand)] !bg-white !px-3.5 !py-2 !text-sm !text-[var(--brand)] hover:!bg-[var(--brand-soft)]"
              >
                Load {activeModel.tag} Example Pair
              </button>

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Quick example presets">
                {modelOptions.map((opt) => {
                  const isLoaded = loadedDemoModel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => loadDemoFor(opt.id)}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold transition ${
                        isLoaded
                          ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                          : "border-[var(--line-strong)] bg-white text-[var(--ink)] hover:border-[var(--brand)]"
                      }`}
                    >
                      {opt.tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {loadedDemoModel && demoByModel[loadedDemoModel] ? (
                <span className="text-sm text-[var(--body)]">
                  <strong className="font-bold text-[var(--ink)]">Loaded:</strong>{" "}
                  {demoByModel[loadedDemoModel].summary}
                </span>
              ) : (
                <span className="text-sm text-[var(--muted)]">
                  Loads curated host &amp; pathogen FASTA sequences
                </span>
              )}
              <button
                type="button"
                onClick={clearForm}
                className="btn-outline !min-h-0 !bg-white !px-3.5 !py-1.5 !text-sm"
              >
                Reset
              </button>
            </div>
          </div>
        </section>

        {/* Step 02: Host & Pathogen Sequence Inputs */}
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg bg-[var(--brand)] px-2.5 py-0.5 font-mono text-sm font-bold text-white">
              02
            </span>
            <h2 className="font-display text-lg font-bold text-[var(--ink)] sm:text-xl">
              Host &amp; Pathogen Sequence Inputs
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <SequencePane
              pole="host"
              title="Host Sequences"
              inputId="deephpi-host-fasta"
              accessionId="deephpi-host-acc"
              seqType={hostInputType}
              onSeqTypeChange={setHostInputType}
              value={hostInput}
              onChange={(val) => {
                setHostInput(val);
                setLoadedDemoModel(null);
                if (error) setError("");
              }}
              onFileOrFetchLoad={(val) => {
                setHostInput(val);
                setHostInputType("protein");
                setLoadedDemoModel(null);
                if (error) setError("");
              }}
              onLoadSample={() => loadDemoFor(model)}
              activeModelTag={activeModel.tag}
              stats={hostStats}
            />

            <SequencePane
              pole="pathogen"
              title="Pathogen Sequences"
              inputId="deephpi-pathogen-fasta"
              accessionId="deephpi-pathogen-acc"
              seqType={pathogenInputType}
              onSeqTypeChange={setPathogenInputType}
              value={pathogenInput}
              onChange={(val) => {
                setPathogenInput(val);
                setLoadedDemoModel(null);
                if (error) setError("");
              }}
              onFileOrFetchLoad={(val) => {
                setPathogenInput(val);
                setPathogenInputType("protein");
                setLoadedDemoModel(null);
                if (error) setError("");
              }}
              onLoadSample={() => loadDemoFor(model)}
              activeModelTag={activeModel.tag}
              stats={pathogenStats}
            />
          </div>
        </section>

        {/* Optional Pairwise TSV Restriction */}
        <details
          open={pairwiseCount > 0 || undefined}
          className="rounded-2xl border border-[var(--line-strong)] bg-[var(--paper)] px-5 py-4"
        >
          <summary className="cursor-pointer text-[15px] font-bold text-[var(--ink)]">
            Optional: Restrict evaluation to specific Host–Pathogen pairs (TSV)
            {pairwiseCount > 0 ? (
              <span className="ml-2 font-mono text-sm text-[var(--host)]">
                ({pairwiseCount.toLocaleString()} pairs specified)
              </span>
            ) : (
              <span className="ml-2 text-sm font-medium text-[var(--muted)]">
                — defaults to all-vs-all screen
              </span>
            )}
          </summary>

          <div className="mt-3.5 space-y-2.5 border-t border-[var(--line)] pt-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[var(--body)]">
              <label htmlFor="deephpi-pairwise">
                Two tab-separated columns without header (<code className="font-mono">host_id ⇥ pathogen_id</code>):
              </label>
              <label className="btn-outline !min-h-0 cursor-pointer !px-3.5 !py-1.5 !text-sm">
                <span>Upload .tsv File</span>
                <input
                  type="file"
                  name="pairwiseFile"
                  accept=".tsv,.txt,.tab"
                  className="visually-hidden"
                  onChange={(e) => {
                    readLocalFile(e.target.files?.[0], (txt) => setPairwiseInput(txt));
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <textarea
              id="deephpi-pairwise"
              name="pairwiseInput"
              rows={3}
              value={pairwiseInput}
              onChange={(e) => {
                setPairwiseInput(e.target.value);
                if (error) setError("");
              }}
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={"host_protein_1\tpathogen_protein_1\nhost_protein_2\tpathogen_protein_3"}
              className="hpi-field resize-y font-mono text-sm leading-6"
            />
          </div>
        </details>

        {/* Rounded Submission Footer */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-5 lg:flex-row lg:items-center">
          <div className="space-y-1 text-sm text-[var(--body)]">
            <p className="font-mono text-[15px] text-[var(--ink)]">
              <strong>{activeModel.label}</strong> ({activeModel.tag} · {activeFeature.label}) ·{" "}
              {hostStats.records} host × {pathogenStats.records} pathogen →{" "}
              <span
                className={
                  candidatePairs > 10000
                    ? "font-bold text-[var(--danger)]"
                    : "font-bold text-[var(--brand)]"
                }
              >
                {candidatePairs.toLocaleString()} candidate pairs
              </span>
            </p>
            <p className="text-[var(--muted)]">
              Returns ranked interactions (<span className="font-mono">P ≥ 0.50</span>), DIAMOND
              SwissProt/GO annotations, and an interactive Cytoscape network.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {securityConfig.required && securityConfig.siteKey ? (
              <TurnstileWidget
                siteKey={securityConfig.siteKey}
                onToken={setTurnstileToken}
                resetKey={turnstileResetKey}
              />
            ) : null}

            <button type="button" onClick={clearForm} className="btn-outline !bg-white">
              Reset
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? "Starting Prediction…" : "Start Prediction →"}
            </button>
          </div>
        </div>
      </form>

      {/* Native Modal Dialog: Model & Input Guide */}
      <dialog
        ref={dialogRef}
        closedby="any"
        aria-labelledby="deephpi-guide-title"
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
            <div>
              <p className="sci-kicker">Reference Guide</p>
              <h1 id="deephpi-guide-title" className="mt-0.5 text-lg font-bold text-[var(--ink)]">
                deepHPI Kingdom Models, Descriptor Vectors &amp; Input Limits
              </h1>
            </div>
            <form method="dialog">
              <button type="submit" autoFocus className="btn-outline !min-h-0 !px-3.5 !py-1.5 !text-sm">
                Close
              </button>
            </form>
          </div>

          <div className="mt-5 space-y-6 text-sm leading-relaxed text-[var(--body)]">
            <div className="hpi-table-region">
              <table className="hpi-table text-left text-sm">
                <thead>
                  <tr className="text-sm font-semibold text-[var(--ink)]">
                    <th className="p-3">Code</th>
                    <th className="p-3">Biological System</th>
                    <th className="p-3">Sensitive Vector</th>
                    <th className="p-3">Faster Vector</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {modelOptions.map((m) => (
                    <tr key={m.id}>
                      <th scope="row" className="p-3 font-mono font-bold text-[var(--host)]">
                        {m.tag}
                      </th>
                      <td className="p-3 font-semibold text-[var(--ink)]">{m.label}</td>
                      <td className="p-3 font-mono">{m.sensitiveDim}</td>
                      <td className="p-3 font-mono text-[var(--muted)]">{m.fastDim}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-6 border-b border-[var(--line)] pb-5 sm:grid-cols-2">
              <div>
                <h2 className="font-bold text-[var(--ink)]">All-vs-All vs. Pairwise TSV</h2>
                <p className="mt-1 text-[var(--muted)]">
                  Leaving the optional pairwise section empty evaluates every{" "}
                  <code className="font-mono">Host × Pathogen</code> combination (up to 10,000 pairs).
                  To evaluate specific pairs only, supply two tab-separated columns without a header
                  row (<code className="font-mono">host_id ⇥ pathogen_id</code>).
                </p>
              </div>
              <div>
                <h2 className="font-bold text-[var(--ink)]">Sequence Length &amp; Nucleotide ORFs</h2>
                <p className="mt-1 text-[var(--muted)]">
                  Protein records require at least <strong>30 standard amino acids</strong> for lag-28
                  descriptors (<code className="font-mono">PAAC</code>,{" "}
                  <code className="font-mono">APAAC</code>, <code className="font-mono">Moreau–Broto</code>).
                  Nucleotide FASTA records are translated via{" "}
                  <code className="font-mono">TransDecoder.LongOrfs</code>.
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-3">
              {serviceLimits.map((lim) => (
                <div key={lim.label}>
                  <dt className="font-medium text-[var(--muted)]">{lim.label}</dt>
                  <dd className="font-mono font-bold text-[var(--ink)]">
                    {lim.value}{" "}
                    <span className="font-sans font-normal text-[var(--muted)]">({lim.note})</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </dialog>
    </div>
  );
}
