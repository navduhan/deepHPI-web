import { useEffect, useMemo, useRef, useState } from "react";
import {
  demoByModel,
  featureOptions,
  modelOptions,
  serviceLimits,
} from "../content/siteContent";
import { api } from "../lib/api";
import { withBasePath } from "../lib/base-path";
import TurnstileWidget from "./TurnstileWidget";
import { ManuscriptCitation } from "./ServiceInformation";

const ACCESSION_EXAMPLES = {
  host: { uniprot: "P04637", ncbi: "NP_006248.1" },
  pathogen: { uniprot: "P0DTC2", ncbi: "NP_705926.1" },
};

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
  reader.onload = () => onLoad(String(reader.result || ""));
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
  const [database, setDatabase] = useState("uniprot");
  const [accessions, setAccessions] = useState("");
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState("");

  const isPathogen = pole === "pathogen";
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
    <div className="space-y-2.5">
      {/* Clean Top Label + Inline Alphabet Radio Buttons + File Upload */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor={inputId}
            className={`text-sm font-bold ${
              isPathogen ? "text-[var(--pathogen)]" : "text-[var(--host)]"
            }`}
          >
            {title}
          </label>

          <fieldset className="inline-flex items-center gap-3 text-xs text-[var(--body)]">
            <legend className="visually-hidden">{title} sequence alphabet</legend>
            {[
              ["protein", "Protein (AA)"],
              ["nucleotide", "Nucleotide (CDS/ORF)"],
            ].map(([val, optLabel]) => (
              <label key={val} className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name={`${pole}-seq-type`}
                  value={val}
                  checked={seqType === val}
                  onChange={() => onSeqTypeChange(val)}
                  className="h-3.5 w-3.5"
                />
                <span>{optLabel}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={onLoadSample}
            className="font-semibold text-[var(--brand)] underline underline-offset-2 hover:text-[var(--brand-dark)]"
          >
            Load {activeModelTag} sample
          </button>
          <span className="text-[var(--line-strong)]" aria-hidden="true">|</span>
          <label className="cursor-pointer font-medium text-[var(--body)] underline underline-offset-2 hover:text-[var(--ink)]">
            <span>Upload FASTA</span>
            <input
              type="file"
              name={`${pole}File`}
              accept=".fa,.faa,.fasta,.fna,.txt"
              className="visually-hidden"
              onChange={(e) => {
                readLocalFile(e.target.files?.[0], onChange);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </div>

      {/* FASTA Textarea */}
      <textarea
        id={inputId}
        name={`${pole}Input`}
        rows={10}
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
        className={`hpi-field resize-y font-mono text-xs leading-5 ${
          isPathogen ? "hpi-field-pathogen" : "hpi-field-host"
        }`}
      />

      {/* Clean Single-Line Footer: Count + Optional Accession Lookup */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
        <span className="font-mono">
          {stats.records.toLocaleString()} seqs · {stats.residues.toLocaleString()}{" "}
          {seqType === "protein" ? "aa (≥30 aa/seq)" : "nt (TransDecoder ORF)"}
        </span>
        <span className="font-mono">max 500 seqs</span>
      </div>

      {seqType === "protein" ? (
        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
          <span className="text-[var(--muted)]">Fetch accession:</span>
          <fieldset className="inline-flex items-center gap-2.5 text-[var(--body)]">
            <legend className="visually-hidden">{title} accession database</legend>
            {[
              ["uniprot", "UniProtKB"],
              ["ncbi", "NCBI"],
            ].map(([dbVal, dbLabel]) => (
              <label key={dbVal} className="inline-flex cursor-pointer items-center gap-1">
                <input
                  type="radio"
                  name={`${pole}-db`}
                  value={dbVal}
                  checked={database === dbVal}
                  onChange={() => setDatabase(dbVal)}
                  className="h-3.5 w-3.5"
                />
                <span>{dbLabel}</span>
              </label>
            ))}
          </fieldset>

          <label htmlFor={accessionId} className="visually-hidden">
            Fetch {pole} protein accessions
          </label>
          <input
            id={accessionId}
            name={`${pole}Accessions`}
            type="text"
            value={accessions}
            onChange={(e) => {
              setAccessions(e.target.value);
              if (fetchError) setFetchError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void fetchAccessions();
              }
            }}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={`e.g. ${sampleAccession}`}
            className="hpi-field min-w-[9rem] flex-1 !px-2.5 !py-1 font-mono text-xs"
          />

          <button
            type="button"
            disabled={fetching}
            onClick={() => void fetchAccessions()}
            className="btn-outline !min-h-0 !px-2.5 !py-1 !text-xs"
          >
            {fetching ? "Fetching…" : "Fetch"}
          </button>

          <button
            type="button"
            onClick={() => void fetchAccessions(sampleAccession)}
            className="font-mono text-[11px] text-[var(--brand)] underline underline-offset-2"
          >
            try {sampleAccession}
          </button>

          {fetchError ? (
            <p className="w-full text-xs font-medium text-[var(--danger)]">{fetchError}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function SubmissionWorkspace({ navigate, initialModel = null }) {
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

  useEffect(() => {
    if (initialModel && modelOptions.some((m) => m.id === initialModel)) {
      setModel(initialModel);
    }
  }, [initialModel]);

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

  const loadDemoFor = (targetModel) => {
    const chosen = targetModel || model;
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
        "Provide valid FASTA records beginning with '>' for both Host and Pathogen sequences (or load a sample dataset above).",
      );
      return;
    }
    if (!pairwiseCount && cartesianPairs > 10000) {
      focusError(
        `The Cartesian screen (${cartesianPairs.toLocaleString()} pairs) exceeds the 10,000-pair limit. Submit fewer sequences or specify a tab-separated pairwise list.`,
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
      {/* Clean Single-Line Header */}
      <header className="flex flex-col justify-between gap-2 border-b border-[var(--line)] pb-4 lg:flex-row lg:items-baseline">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-[1.7rem] lg:whitespace-nowrap">
          Predict Host–Pathogen Protein Interactions
        </h1>
        <p className="font-mono text-xs text-[var(--muted)] sm:whitespace-nowrap">
          ≤500 host × ≤500 pathogen sequences · ≤10,000 candidate pairs/job
        </p>
      </header>

      {error ? (
        <div
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className="border-l-4 border-[var(--danger)] bg-[var(--danger-soft)] px-4 py-3 text-sm font-medium text-[var(--danger)] outline-none"
        >
          {error}
        </div>
      ) : null}

      <form method="post" onSubmit={onSubmit} noValidate className="space-y-6">
        {/* Clean Inline Parameter Selection Strip */}
        <div className="grid gap-6 border-b border-[var(--line)] pb-5 lg:grid-cols-[1.35fr_0.95fr]">
          <fieldset className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="text-xs font-bold text-[var(--ink)]">
                Biological Kingdom Model
              </legend>
              <button
                type="button"
                onClick={openGuideModal}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand)] underline underline-offset-2 hover:text-[var(--brand-dark)]"
              >
                <span aria-hidden="true">ⓘ</span>
                <span>Model &amp; parameter guide</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-0.5 text-sm">
              {modelOptions.map((opt) => {
                const selected = model === opt.id;
                return (
                  <label key={opt.id} className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="model-family"
                      value={opt.id}
                      checked={selected}
                      onChange={() => changeModel(opt.id)}
                      className="h-4 w-4"
                    />
                    <span className={selected ? "font-semibold text-[var(--ink)]" : "text-[var(--body)]"}>
                      {opt.label}{" "}
                      <span className="font-mono text-xs text-[var(--muted)]">({opt.tag})</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="text-xs text-[var(--muted)]">
              {activeModel.note} Vector:{" "}
              <span className="font-mono text-[var(--body)]">
                {feature === "best" ? activeModel.sensitiveDim : activeModel.fastDim}
              </span>
            </p>
          </fieldset>

          <fieldset className="space-y-2 lg:border-l lg:border-[var(--line)] lg:pl-6">
            <legend className="text-xs font-bold text-[var(--ink)]">
              Feature Extraction Profile
            </legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-0.5 text-sm">
              {featureOptions.map((opt) => {
                const selected = feature === opt.id;
                return (
                  <label key={opt.id} className="inline-flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="prediction-mode"
                      value={opt.id}
                      checked={selected}
                      onChange={() => setFeature(opt.id)}
                      className="h-4 w-4"
                    />
                    <span className={selected ? "font-semibold text-[var(--ink)]" : "text-[var(--body)]"}>
                      {opt.label}
                      {opt.id === "best" ? (
                        <span className="ml-1.5 text-xs font-normal text-[var(--muted)]">
                          (recommended)
                        </span>
                      ) : null}
                    </span>
                  </label>
                );
              })}
            </div>
            <p className="text-xs text-[var(--muted)]">{activeFeature.note}</p>
          </fieldset>
        </div>

        {/* Prominent Sample Sequence Toolbar Right Above the FASTA Editors */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--subtle)] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadDemoFor(model)}
              className="btn-outline !min-h-0 !border-[var(--brand)] !bg-white !px-3 !py-1.5 !text-xs !font-semibold !text-[var(--brand)] hover:!bg-[var(--brand-soft)]"
            >
              Load {activeModel.label} ({activeModel.tag}) Example Sequences
            </button>
            <span className="hidden text-[var(--muted)] sm:inline">or switch sample:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {modelOptions.map((opt) => {
                const isLoaded = loadedDemoModel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => loadDemoFor(opt.id)}
                    className={`rounded px-2 py-1 font-mono text-[11px] font-semibold transition ${
                      isLoaded
                        ? "bg-[var(--brand)] text-white"
                        : "bg-white text-[var(--body)] ring-1 ring-[var(--line-strong)] hover:ring-[var(--brand)]"
                    }`}
                  >
                    {opt.tag}
                  </button>
                );
              })}
            </div>
          </div>

          {loadedDemoModel && demoByModel[loadedDemoModel] ? (
            <span className="text-[var(--body)]">
              <strong className="font-semibold text-[var(--ink)]">Loaded:</strong>{" "}
              {demoByModel[loadedDemoModel].summary}
            </span>
          ) : (
            <span className="text-[var(--muted)]">
              Loads verified full-length SwissProt host &amp; pathogen sequences
            </span>
          )}
        </div>

        {/* Clean Two-Column Sequence Editors */}
        <div className="grid gap-8 lg:grid-cols-2">
          <SequencePane
            pole="host"
            title="Host FASTA Sequences"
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
            title="Pathogen FASTA Sequences"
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

        {/* Collapsible Optional Pairwise Restriction */}
        <details
          open={pairwiseCount > 0 || undefined}
          className="border-t border-[var(--line)] pt-4"
        >
          <summary className="cursor-pointer text-xs font-semibold text-[var(--body)] hover:text-[var(--ink)]">
            Optional: Restrict evaluation to specific Host–Pathogen pairs (tab-separated TSV)
            {pairwiseCount > 0 ? (
              <span className="ml-2 font-mono text-[var(--host)]">
                ({pairwiseCount.toLocaleString()} pairs specified)
              </span>
            ) : (
              <span className="ml-2 font-normal text-[var(--muted)]">
                — defaults to all-vs-all Cartesian screen
              </span>
            )}
          </summary>

          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
              <label htmlFor="deephpi-pairwise">
                Two tab-separated columns without header (<code className="font-mono">host_id ⇥ pathogen_id</code>):
              </label>
              <label className="cursor-pointer font-medium text-[var(--brand)] underline underline-offset-2">
                <span>Upload .tsv file</span>
                <input
                  type="file"
                  name="pairwiseFile"
                  accept=".tsv,.txt,.tab"
                  className="visually-hidden"
                  onChange={(e) => {
                    readLocalFile(e.target.files?.[0], setPairwiseInput);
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
              className="hpi-field resize-y font-mono text-xs leading-5"
            />
          </div>
        </details>

        {/* Clean Single-Row Submission Bar */}
        <div className="flex flex-col justify-between gap-4 border-t border-[var(--line)] pt-5 lg:flex-row lg:items-center">
          <div className="space-y-1 text-xs text-[var(--muted)]">
            <p className="font-mono text-[var(--ink)]">
              <strong>{activeModel.tag}</strong> ({activeFeature.label}) ·{" "}
              {hostStats.records} host × {pathogenStats.records} pathogen →{" "}
              <span className={candidatePairs > 10000 ? "font-bold text-[var(--danger)]" : "font-semibold"}>
                {candidatePairs.toLocaleString()} candidate pairs
              </span>
            </p>
            <p>
              Returns ranked interaction probabilities (<span className="font-mono">P ≥ 0.50</span>),
              DIAMOND SwissProt/GO annotations, and a bipartite Cytoscape graph.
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

            <button type="button" onClick={clearForm} className="btn-outline">
              Reset
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? "Submitting…" : "Run DeepHPI Prediction"}
            </button>
          </div>
        </div>
      </form>

      <ManuscriptCitation compact />

      {/* Native Modal Dialog: Model & Parameter Guide */}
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
                DeepHPI Model Abbreviations, Descriptor Vectors &amp; Input Rules
              </h1>
            </div>
            <form method="dialog">
              <button type="submit" autoFocus className="btn-outline !min-h-0 !px-3 !py-1 !text-xs">
                Close
              </button>
            </form>
          </div>

          <div className="mt-5 space-y-6 text-xs leading-relaxed text-[var(--body)]">
            <div className="hpi-table-region">
              <table className="hpi-table text-left">
                <thead>
                  <tr className="text-[11px] font-semibold text-[var(--ink)]">
                    <th className="p-2.5">Code</th>
                    <th className="p-2.5">Biological System</th>
                    <th className="p-2.5">Sensitive Vector</th>
                    <th className="p-2.5">Faster Vector</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {modelOptions.map((m) => (
                    <tr key={m.id}>
                      <th scope="row" className="p-2.5 font-mono font-bold text-[var(--host)]">
                        {m.tag}
                      </th>
                      <td className="p-2.5 font-medium text-[var(--ink)]">{m.label}</td>
                      <td className="p-2.5 font-mono">{m.sensitiveDim}</td>
                      <td className="p-2.5 font-mono text-[var(--muted)]">{m.fastDim}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-6 border-b border-[var(--line)] pb-5 sm:grid-cols-2">
              <div>
                <h2 className="font-bold text-[var(--ink)]">All-vs-All vs. Pairwise TSV Screening</h2>
                <p className="mt-1 text-[var(--muted)]">
                  Leaving the optional pairwise section empty evaluates every{" "}
                  <code className="font-mono">Host × Pathogen</code> combination (up to 10,000 pairs).
                  To evaluate specific candidate pairs only, supply two tab-separated columns without a
                  header row (<code className="font-mono">host_id ⇥ pathogen_id</code>).
                </p>
              </div>
              <div>
                <h2 className="font-bold text-[var(--ink)]">Minimum Length &amp; Nucleotide ORFs</h2>
                <p className="mt-1 text-[var(--muted)]">
                  Protein records require at least <strong>30 standard amino acids</strong> for lag-28
                  autocorrelation descriptors (<code className="font-mono">PAAC</code>,{" "}
                  <code className="font-mono">APAAC</code>, <code className="font-mono">Moreau–Broto</code>).
                  Nucleotide FASTA records are translated automatically via{" "}
                  <code className="font-mono">TransDecoder.LongOrfs</code>.
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
              {serviceLimits.map((lim) => (
                <div key={lim.label}>
                  <dt className="text-[var(--muted)]">{lim.label}</dt>
                  <dd className="font-mono font-semibold text-[var(--ink)]">
                    {lim.value} <span className="font-sans font-normal text-[var(--muted)]">({lim.note})</span>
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
