import { useEffect, useMemo, useState } from "react";
import { BipartiteInteractomeSVG } from "./components/BipartiteInteractomeSVG";
import { DeepHpiPipelineSVG } from "./components/DeepHpiPipelineSVG";
import { NetworkGraph } from "./components/NetworkGraph";
import { ResultsTable } from "./components/ResultsTable";
import { RouteLink } from "./components/AppShell";
import { SubmissionWorkspace } from "./components/SubmissionWorkspace";
import { ManuscriptCitation, ServiceLimits } from "./components/ServiceInformation";
import {
  aboutParagraphs,
  covidProteins,
  datasetParagraphs,
  manuscriptCitation,
  modelOptions,
} from "./content/siteContent";
import { api } from "./lib/api";
import { withBasePath } from "./lib/base-path";

function PageHeader({ kicker, title, detail, actions }) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-[var(--line)] pb-6 lg:flex-row lg:items-end">
      <div className="max-w-3xl">
        {kicker ? <p className="sci-kicker">{kicker}</p> : null}
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--ink)] sm:text-3xl">
          {title}
        </h1>
        {detail ? (
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{detail}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2.5">{actions}</div> : null}
    </header>
  );
}

function JobStatusText({ status }) {
  const styles = {
    queued: "text-amber-700 bg-amber-50",
    running: "text-[var(--host)] bg-[var(--host-soft)]",
    completed: "text-[var(--ok)] bg-[var(--ok-soft)]",
    failed: "text-[var(--danger)] bg-[var(--danger-soft)]",
  };
  return (
    <span
      className={`rounded px-2.5 py-0.5 font-mono text-xs font-semibold capitalize ${
        styles[status] || "bg-[var(--subtle)] text-[var(--muted)]"
      }`}
    >
      {status}
    </span>
  );
}

function parseCovidTable(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const header = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const columns = line.split(",");
    return Object.fromEntries(header.map((key, idx) => [key, columns[idx] || ""]));
  });
}

function downloadCovidRows(selectedProtein, rows) {
  if (!rows.length) return;
  const header = ["Host accession", "Gene symbol", "Viral protein", "Viral accession"];
  const body = rows.map((row) =>
    [row.proteinA || "", row.Gene_Symbol || "", row.proteinB || "", row.Accession || ""].join("\t"),
  );
  const blob = new Blob([[header.join("\t"), ...body].join("\n")], {
    type: "text/tab-separated-values",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${selectedProtein}_ppi.tsv`;
  link.click();
  URL.revokeObjectURL(url);
}

function normalizeCovidNetwork(rawNetwork, selectedProtein) {
  const sourceNodes = Array.isArray(rawNetwork?.nodes) ? rawNetwork.nodes : [];
  const sourceEdges = Array.isArray(rawNetwork?.edges) ? rawNetwork.edges : [];

  const nodes = sourceNodes.map((node) => {
    const isPathogen = node.id === selectedProtein || node.label === selectedProtein;
    return {
      id: node.id,
      label: node.label || node.id,
      type: isPathogen ? "pathogen" : "host",
      degree: 0,
      hit: "",
      hitAccession: "",
      description: "",
      organism: "",
      go: "",
    };
  });

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const edges = sourceEdges.map((edge, idx) => {
    const sNode = nodeMap.get(edge.source);
    const tNode = nodeMap.get(edge.target);
    if (sNode) sNode.degree += 1;
    if (tNode) tNode.degree += 1;
    return {
      id: edge.id || `${edge.source}-${edge.target}-${idx}`,
      source: edge.source,
      target: edge.target,
    };
  });

  const interactions = edges.map((edge) => {
    const sNode = nodeMap.get(edge.source);
    const tNode = nodeMap.get(edge.target);
    const hostNode = sNode?.type === "host" ? sNode : tNode;
    const pathogenNode = sNode?.type === "pathogen" ? sNode : tNode;
    return {
      id: edge.id,
      hostProtein: hostNode?.label || hostNode?.id || edge.source,
      hostHit: "",
      pathogenProtein: pathogenNode?.label || pathogenNode?.id || edge.target,
      pathogenHit: "",
      confidence: 0,
    };
  });

  return { nodes, edges, interactions };
}

export function SubmitPage({ navigate, initialModel }) {
  return <SubmissionWorkspace navigate={navigate} initialModel={initialModel} />;
}

export function HomePage({ navigate }) {
  const structuralCovid = ["SARS-CoV-2_spike", "SARS-CoV-2_N", "SARS-CoV-2_M", "SARS-CoV-2_E"].filter(
    (p) => covidProteins.includes(p),
  );
  const nspCovid = covidProteins.filter((p) => p.includes("_nsp"));
  const orfCovid = covidProteins.filter((p) => p.includes("_ORF"));

  return (
    <div className="space-y-12">
      {/* Section 1: Open Two-Column Scientific Lead + Unboxed Interactive Bipartite Network */}
      <section className="grid items-start gap-10 lg:grid-cols-[0.95fr_1.15fr]">
        <div className="space-y-5">
          <p className="text-xs text-[var(--muted)]">
            <a
              href={manuscriptCitation.doiUrl}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              Briefings in Bioinformatics (2022)
            </a>{" "}
            · doi:10.1093/bib/bbac125 · PMID 35511057
          </p>

          <h1 className="font-display text-3xl font-bold leading-[1.16] tracking-tight text-[var(--ink)] sm:text-4xl">
            Sequence-based prediction and network analysis of host–pathogen protein interactions
          </h1>

          <p className="text-[15px] leading-relaxed text-[var(--body)]">
            deepHPI predicts inter-species protein–protein interactions directly from amino acid or
            nucleotide FASTA sequences across{" "}
            <strong>Plant–Pathogen, Human–Bacteria, Human–Virus, and Animal–Pathogen</strong>{" "}
            systems using kingdom-specific 1D convolutional neural networks, DIAMOND SwissProt/GO
            functional annotation, and interactive Cytoscape bipartite graphs.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <RouteLink href="/submit" navigate={navigate} className="btn-primary">
              Predict Host × Pathogen FASTA →
            </RouteLink>
            <RouteLink
              href="/human-covid-ppi"
              navigate={navigate}
              className="text-sm font-semibold text-[var(--brand)] underline underline-offset-4 hover:text-[var(--brand-dark)]"
            >
              Browse Human–SARS-CoV-2 Atlas (27 proteins)
            </RouteLink>
          </div>

          <p className="border-t border-[var(--line)] pt-4 text-xs leading-relaxed text-[var(--muted)]">
            <strong className="font-semibold text-[var(--ink)]">Scope:</strong> 4 kingdom model
            families · 8 trained CNN checkpoints (Sensitive &amp; Faster) · Protein &amp; nucleotide
            (TransDecoder ORF) inputs · Up to 10,000 candidate pairs per run.
          </p>
        </div>

        <BipartiteInteractomeSVG
          onSelectModel={(modelCode) => navigate(`/submit?model=${encodeURIComponent(modelCode)}`)}
        />
      </section>

      {/* Section 2: Clean Booktabs Table of the 4 Trained Kingdom Models (Zero Bento Cards!) */}
      <section className="space-y-3 border-t border-[var(--line)] pt-10">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
          <div>
            <p className="sci-kicker">Trained Model Families</p>
            <h2 id="home-models-heading" className="mt-0.5 font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
              Kingdom-stratified host–pathogen inference architectures
            </h2>
          </div>
          <RouteLink
            href="/datasets"
            navigate={navigate}
            className="text-xs font-semibold text-[var(--brand)] underline underline-offset-2"
          >
            Training benchmarks &amp; dataset provenance →
          </RouteLink>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="home-models-heading"
          className="hpi-table-region"
        >
          <table className="hpi-table hpi-table-responsive text-left text-xs sm:text-[13px]">
            <thead>
              <tr className="text-xs font-semibold text-[var(--ink)]">
                <th className="px-3.5 py-3">Model</th>
                <th className="px-3.5 py-3">Biological Scope</th>
                <th className="px-3.5 py-3">Sensitive Descriptor Vector</th>
                <th className="px-3.5 py-3">Faster Vector</th>
                <th className="px-3.5 py-3 text-right">Workbench</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {modelOptions.map((m) => (
                <tr key={m.id}>
                  <th scope="row" className="whitespace-nowrap px-3.5 py-3 font-semibold text-[var(--ink)]">
                    {m.label}{" "}
                    <span className="font-mono text-xs font-normal text-[var(--muted)]">({m.tag})</span>
                  </th>
                  <td data-label="Scope" className="px-3.5 py-3 text-[var(--body)]">
                    {m.note}
                  </td>
                  <td data-label="Sensitive Vector" className="whitespace-nowrap px-3.5 py-3 font-mono text-xs text-[var(--body)]">
                    {m.sensitiveDim}
                  </td>
                  <td data-label="Faster Vector" className="whitespace-nowrap px-3.5 py-3 font-mono text-xs text-[var(--muted)]">
                    {m.fastDim}
                  </td>
                  <td data-label="Workbench" className="whitespace-nowrap px-3.5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => navigate(`/submit?model=${encodeURIComponent(m.id)}`)}
                      className="font-semibold text-[var(--brand)] underline underline-offset-2 hover:text-[var(--brand-dark)]"
                    >
                      Predict {m.tag} →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Unboxed Horizontal 1D-CNN Pipeline Figure */}
      <section className="pt-2">
        <DeepHpiPipelineSVG />
      </section>

      {/* Section 4: Open SARS-CoV-2 Interactome Index (Typographic Index, No Squared Chips!) */}
      <section className="space-y-4 border-t border-[var(--line)] pt-10">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
          <div>
            <p className="sci-kicker">Curated Reference Interactome</p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
              Human × SARS-CoV-2 protein interaction atlas (27 viral baits)
            </h2>
          </div>
          <RouteLink
            href="/human-covid-ppi"
            navigate={navigate}
            className="text-xs font-semibold text-[var(--brand)] underline underline-offset-2"
          >
            Open interactive tables &amp; Cytoscape graphs →
          </RouteLink>
        </div>

        <p className="max-w-4xl text-sm leading-relaxed text-[var(--body)]">
          Explore pre-compiled human host cellular interactors across SARS-CoV-2 structural,
          replicase non-structural, and accessory proteins. Select any viral protein below to launch
          its bipartite Cytoscape network directly:
        </p>

        <dl className="grid gap-5 pt-1 text-xs sm:grid-cols-3">
          {[
            ["Structural proteins", structuralCovid],
            ["Non-structural (replicase)", nspCovid],
            ["Accessory factors", orfCovid],
          ].map(([groupTitle, list]) => (
            <div key={groupTitle} className="border-l-2 border-[var(--line-strong)] pl-3.5">
              <dt className="font-semibold text-[var(--ink)]">{groupTitle}</dt>
              <dd className="mt-1.5 leading-6 text-[var(--muted)]">
                {list.map((prot, idx) => (
                  <span key={prot}>
                    {idx > 0 ? " · " : ""}
                    <RouteLink
                      href={`/human-covid-ppi/${encodeURIComponent(prot)}`}
                      navigate={navigate}
                      className="font-mono text-[var(--brand)] hover:underline"
                    >
                      {prot.replace("SARS-CoV-2_", "")}
                    </RouteLink>
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <ManuscriptCitation />
    </div>
  );
}

export function AboutPage({ navigate }) {
  return (
    <div className="space-y-10">
      <PageHeader
        kicker="About deepHPI"
        title="Deep learning platform for host–pathogen protein–protein interaction discovery"
        detail="Overview of the convolutional sequence-descriptor architecture, functional homology annotation, and bipartite network analysis published in Briefings in Bioinformatics."
        actions={
          <RouteLink href="/submit" navigate={navigate} className="btn-primary">
            Open Predict PPI →
          </RouteLink>
        }
      />

      {/* Flowing Scientific Prose + Clean Academic Figure (No Stacked Boxes!) */}
      <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4 text-[15px] leading-relaxed text-[var(--body)]">
          {aboutParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        <figure className="m-0 space-y-2.5">
          <img
            src={withBasePath("/assets/DeepHPI-GA.png")}
            alt="Published DeepHPI graphical abstract illustrating sequence encoding, 1D-CNN inference, and network visualization"
            className="w-full border-y border-[var(--line)] py-3"
          />
          <figcaption className="text-xs leading-relaxed text-[var(--muted)]">
            <strong className="font-semibold text-[var(--ink)]">Figure 1.</strong> Overview of the
            deepHPI workflow from dual host–pathogen sequence cohorts through physicochemical
            feature extraction, 1D-CNN classification, DIAMOND SwissProt/GO annotation, and
            Cytoscape network visualization (Kaundal <em>et al.</em>, 2022).
          </figcaption>
        </figure>
      </div>

      <ManuscriptCitation />
    </div>
  );
}

export function DatasetsPage({ navigate }) {
  return (
    <div className="space-y-10">
      <PageHeader
        kicker="Models & Benchmark Data"
        title="Curated host–pathogen training cohorts & checkpoint specifications"
        detail="Experimental interaction curation from HPIDB and PredHPI, non-interacting negative sampling, and input vector dimensions across all eight trained CNN checkpoints."
        actions={
          <RouteLink href="/submit" navigate={navigate} className="btn-primary">
            Screen Sequences →
          </RouteLink>
        }
      />

      {/* Flowing Academic Prose Alongside Clean Benchmark Figure (Zero "Benchmark Note 01/02/03" Cards!) */}
      <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4 text-[15px] leading-relaxed text-[var(--body)]">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">
            Benchmark dataset construction &amp; negative-pair curation
          </h2>
          {datasetParagraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <figure className="m-0 space-y-2.5">
          <img
            src={withBasePath("/assets/DeepHPI_Dataset.png")}
            alt="DeepHPI benchmark dataset assembly from HPIDB, PredHPI, and Russell negative dataset across human, animal, and plant systems"
            className="w-full border-y border-[var(--line)] py-3"
          />
          <figcaption className="text-xs leading-relaxed text-[var(--muted)]">
            <strong className="font-semibold text-[var(--ink)]">Figure 1.</strong> Assembly and 9:1
            training/testing partitioning of positive host–pathogen interaction pairs (HPIDB and
            PredHPI) and shortest-path negative controls across human, animal, and plant systems.
          </figcaption>
        </figure>
      </div>

      {/* Clean Booktabs Checkpoint Specification Table */}
      <section className="space-y-3 border-t border-[var(--line)] pt-8">
        <div>
          <h2 id="model-spec-heading" className="font-display text-xl font-bold text-[var(--ink)]">
            Table 1. Descriptor encodings and input vector dimensions across all eight checkpoints
          </h2>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="model-spec-heading"
          className="hpi-table-region"
        >
          <table className="hpi-table hpi-table-responsive text-left text-xs sm:text-[13px]">
            <thead>
              <tr className="text-xs font-semibold text-[var(--ink)]">
                <th className="p-3.5">Code</th>
                <th className="p-3.5">System</th>
                <th className="p-3.5">Sensitive Checkpoint (Best_*.pth)</th>
                <th className="p-3.5">Faster Checkpoint (Fast_*.pth)</th>
                <th className="p-3.5">Target Taxa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {modelOptions.map((m) => (
                <tr key={m.id}>
                  <th scope="row" className="p-3.5 font-mono font-bold text-[var(--host)]">
                    {m.tag}
                  </th>
                  <td data-label="System" className="p-3.5 font-semibold text-[var(--ink)]">
                    {m.label}
                  </td>
                  <td data-label="Sensitive" className="p-3.5 font-mono text-xs text-[var(--body)]">
                    {m.sensitiveDim}
                  </td>
                  <td data-label="Faster" className="p-3.5 font-mono text-xs text-[var(--muted)]">
                    {m.fastDim}
                  </td>
                  <td data-label="Target Taxa" className="p-3.5 text-[var(--muted)]">
                    {m.hosts} × {m.pathogens}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ManuscriptCitation />
    </div>
  );
}

const helpContents = [
  ["quick-start", "Quick start"],
  ["sequence-input", "Sequence & ORF formatting"],
  ["model-family", "Kingdom models"],
  ["prediction-mode", "Sensitive vs. Faster"],
  ["pairwise", "Pairwise TSV filter"],
  ["results", "Ranked report & GO"],
  ["network", "Cytoscape network"],
  ["limits", "Submission thresholds"],
  ["privacy", "Job tokens & retention"],
  ["troubleshooting", "Troubleshooting"],
  ["citation", "Citation"],
];

export function HelpPage({ navigate }) {
  return (
    <div className="space-y-8">
      <PageHeader
        kicker="User Manual"
        title="Input preparation, model selection & output interpretation"
        detail="Documentation for FASTA formatting, nucleotide ORF extraction, candidate-pair filtering, SwissProt/GO homology tables, and bipartite network visualization."
        actions={
          <RouteLink href="/submit" navigate={navigate} className="btn-primary">
            Open Predict PPI →
          </RouteLink>
        }
      />

      <div className="grid items-start gap-10 lg:grid-cols-[210px_minmax(0,1fr)]">
        {/* Clean Left Contents Rail (border-r hairline, NOT a box!) */}
        <aside className="lg:sticky lg:top-20 lg:border-r lg:border-[var(--line)] lg:pr-5">
          <p className="text-xs font-bold text-[var(--ink)]">On this page</p>
          <nav aria-label="Manual sections" className="mt-2.5">
            <ol className="space-y-1.5 text-xs">
              {helpContents.map(([id, label]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="block py-0.5 text-[var(--muted)] transition hover:text-[var(--host)]"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        {/* Clean Continuous Documentation Stream Divided by Hairlines */}
        <div className="min-w-0 divide-y divide-[var(--line)] text-sm leading-relaxed text-[var(--body)]">
          <section id="quick-start" className="scroll-mt-20 pb-7 space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">1. Quick start</h2>
            <ol className="list-decimal space-y-1.5 pl-5">
              <li>
                <strong>Select a biological kingdom model</strong> (<code className="font-mono">PP</code>,{" "}
                <code className="font-mono">HBP</code>, <code className="font-mono">HVP</code>, or{" "}
                <code className="font-mono">AP</code>) matching your host and pathogen organisms.
              </li>
              <li>
                <strong>Choose a feature extraction profile:</strong> <em>Sensitive</em> (multi-descriptor
                fusion, recommended) or <em>Faster</em> (single-descriptor rapid screen).
              </li>
              <li>
                <strong>Supply Host and Pathogen FASTA records</strong> via paste, file upload, or
                direct UniProtKB / NCBI Protein accession lookup.
              </li>
              <li>
                <strong>Optionally restrict candidate pairs</strong> with a two-column tab-separated
                list (<code className="font-mono">host_id ⇥ pathogen_id</code>), or leave blank for
                all-vs-all Cartesian evaluation.
              </li>
              <li>
                <strong>Inspect and export results</strong> as TSV/CSV tables alongside interactive
                Cytoscape graphs (PNG and JSON).
              </li>
            </ol>
          </section>

          <section id="sequence-input" className="scroll-mt-20 py-7 space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              2. Sequence &amp; ORF formatting
            </h2>
            <p>
              Host and pathogen sequences are entered in separate FASTA editors. Every record must
              start with a <code className="font-mono text-[var(--ink)]">&gt;identifier</code> header
              whose first whitespace-delimited token is unique within that input side.
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Protein FASTA (AA):</strong> Accepts standard IUPAC amino acid characters.
                Each protein must contain at least <strong>30 canonical amino acids</strong> so
                lag-28 autocorrelation descriptors (<code className="font-mono">PAAC</code>,{" "}
                <code className="font-mono">APAAC</code>, <code className="font-mono">Moreau–Broto</code>)
                can be computed cleanly.
              </li>
              <li>
                <strong>Nucleotide FASTA (NT):</strong> Accepts <code className="font-mono">A, C, G, T, U, N</code>{" "}
                and standard ambiguity symbols. Candidate open reading frames are translated
                automatically with <code className="font-mono">TransDecoder.LongOrfs</code> prior to
                feature extraction.
              </li>
            </ul>
          </section>

          <section id="model-family" className="scroll-mt-20 py-7 space-y-2">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              3. Kingdom model selection
            </h2>
            <p>
              Use <strong>Plant–Pathogen (PP)</strong> for plant hosts and phytopathogens;{" "}
              <strong>Human–Bacteria (HBP)</strong> for bacterial effectors and human host targets;{" "}
              <strong>Human–Virus (HVP)</strong> for viral proteins and human cellular factors; and{" "}
              <strong>Animal–Pathogen (AP)</strong> for broader vertebrate or veterinary host–pathogen
              cohorts.
            </p>
          </section>

          <section id="prediction-mode" className="scroll-mt-20 py-7 space-y-2">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              4. Sensitive vs. Faster checkpoints
            </h2>
            <p>
              <strong>Sensitive</strong> executes the complete multi-descriptor stack (<code className="font-mono">252-d</code>{" "}
              for <code className="font-mono">PP</code>; <code className="font-mono">1,230-d</code>{" "}
              for <code className="font-mono">HBP</code>, <code className="font-mono">HVP</code>, and{" "}
              <code className="font-mono">AP</code>). <strong>Faster</strong> uses a streamlined
              descriptor representation (<code className="font-mono">152-d APAAC</code> or{" "}
              <code className="font-mono">686-d Conjoint Triad</code>) for rapid exploratory screening.
            </p>
          </section>

          <section id="pairwise" className="scroll-mt-20 py-7 space-y-2.5">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              5. Optional pairwise TSV filter
            </h2>
            <p>
              Leave the pairwise field empty to evaluate every <code className="font-mono">Host × Pathogen</code>{" "}
              combination. To score specific pairs only, provide two tab-separated columns without a
              header row:
            </p>
            <pre className="overflow-x-auto border-l-2 border-[var(--line-strong)] bg-[var(--subtle)] px-3.5 py-2.5 font-mono text-xs text-[var(--ink)]">
              {"host_protein_1\tpathogen_protein_1\nhost_protein_2\tpathogen_protein_3"}
            </pre>
          </section>

          <section id="results" className="scroll-mt-20 py-7 space-y-2">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              6. Ranked report &amp; SwissProt / Gene Ontology annotation
            </h2>
            <p>
              Candidate pairs scoring at or above <code className="font-mono">0.50</code> are
              ordered by descending confidence alongside top DIAMOND SwissProt homologs, organism
              annotations, and Gene Ontology (GO) terms. Results can be exported in TSV or CSV
              format, and individual sequences can be inspected directly from each row.
            </p>
          </section>

          <section id="network" className="scroll-mt-20 py-7 space-y-2">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              7. Bipartite Cytoscape network
            </h2>
            <p>
              Host targets (navy) and pathogen proteins (burgundy) are rendered as an interactive
              bipartite graph supporting Force (CoSE), Concentric, Circular, Hierarchy, and Grid
              layouts, node-degree inspection, 2× PNG image export, and JSON graph export.
            </p>
          </section>

          <div id="limits" className="scroll-mt-20 py-7">
            <ServiceLimits />
          </div>

          <section id="privacy" className="scroll-mt-20 py-7 space-y-2">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              9. Browser-scoped job tokens &amp; 30-day retention
            </h2>
            <p>
              Submitted jobs issue an unguessable access token saved locally in your browser profile.
              Revisit completed reports from the same browser within 30 days, and export TSV/JSON
              files for permanent archival.
            </p>
          </section>

          <section id="troubleshooting" className="scroll-mt-20 py-7 space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              10. Troubleshooting
            </h2>
            <dl className="space-y-3">
              <div>
                <dt className="font-semibold text-[var(--ink)]">Protein sequence shorter than 30 aa</dt>
                <dd className="text-[var(--muted)]">
                  Lag-28 sequence descriptors require at least 30 canonical amino acids per protein record.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--ink)]">Candidate-pair limit exceeded</dt>
                <dd className="text-[var(--muted)]">
                  Keep <code className="font-mono">Host × Pathogen ≤ 10,000</code> or upload an explicit
                  two-column pairwise TSV list (≤ 10,000 rows).
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[var(--ink)]">Completed job with zero predicted interactions</dt>
                <dd className="text-[var(--muted)]">
                  Indicates that no submitted candidate pair scored ≥ 0.50 under the selected kingdom
                  model and descriptor profile.
                </dd>
              </div>
            </dl>
          </section>

          <div id="citation" className="scroll-mt-20 pt-2">
            <ManuscriptCitation />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CovidPage({ protein = null, navigate }) {
  const [selectedProtein, setSelectedProtein] = useState("SARS-CoV-2_spike");
  const [rows, setRows] = useState([]);
  const [network, setNetwork] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterText, setFilterText] = useState("");

  const viewingNetwork = Boolean(protein);

  useEffect(() => {
    if (protein) setSelectedProtein(protein);
  }, [protein]);

  useEffect(() => {
    let active = true;
    async function loadDataset() {
      setLoading(true);
      setError("");
      try {
        if (viewingNetwork) {
          const response = await fetch(withBasePath(`/covid/${selectedProtein}_ppi.json`));
          if (!response.ok) throw new Error("Unable to load the selected SARS-CoV-2 network.");
          const rawNetwork = await response.json();
          if (active) {
            setNetwork(normalizeCovidNetwork(rawNetwork, selectedProtein));
            setRows([]);
          }
          return;
        }

        const response = await fetch(withBasePath(`/covid/${selectedProtein}_ppi.txt`));
        if (!response.ok) throw new Error("Unable to load the selected SARS-CoV-2 interaction set.");
        const text = await response.text();
        if (active) {
          setRows(parseCovidTable(text));
          setNetwork(null);
        }
      } catch (datasetError) {
        if (active) {
          setError(datasetError.message);
          setRows([]);
          setNetwork(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadDataset();
    return () => {
      active = false;
    };
  }, [selectedProtein, viewingNetwork]);

  const filteredRows = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      `${r.proteinA || ""} ${r.Gene_Symbol || ""} ${r.proteinB || ""}`
        .toLowerCase()
        .includes(q),
    );
  }, [filterText, rows]);

  const previewRows = filteredRows.slice(0, 200);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Human × SARS-CoV-2 Interactome Atlas"
        title={
          viewingNetwork
            ? `Bipartite network: ${selectedProtein}`
            : "Curated SARS-CoV-2 host–pathogen interactions (27 viral proteins)"
        }
        detail={
          viewingNetwork
            ? "Interactive Cytoscape graph of human cellular proteins associated with the selected SARS-CoV-2 viral bait."
            : "Select any SARS-CoV-2 structural, non-structural, or accessory protein to inspect human host targets, filter gene symbols, download TSV data, or open its network graph."
        }
        actions={
          viewingNetwork ? (
            <RouteLink href="/human-covid-ppi" navigate={navigate} className="btn-outline">
              ← Back to Interaction Table
            </RouteLink>
          ) : (
            <RouteLink
              href={`/human-covid-ppi/${encodeURIComponent(selectedProtein)}`}
              navigate={navigate}
              className="btn-primary"
            >
              Open {selectedProtein.replace("SARS-CoV-2_", "")} Network →
            </RouteLink>
          )
        }
      />

      {viewingNetwork ? (
        loading ? (
          <p className="py-8 text-sm text-[var(--muted)]">
            Loading {selectedProtein} interaction network…
          </p>
        ) : error ? (
          <div className="border-l-4 border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm font-medium text-[var(--danger)]">
            {error}
          </div>
        ) : network?.nodes ? (
          <NetworkGraph
            nodes={network.nodes}
            edges={network.edges}
            interactions={network.interactions}
          />
        ) : (
          <p className="py-8 text-sm text-[var(--muted)]">
            No network data available for {selectedProtein}.
          </p>
        )
      ) : (
        <div className="space-y-4">
          {/* Clean Horizontal Toolbar (No Heavy Side Card!) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="covid-protein-select" className="text-xs font-semibold text-[var(--body)]">
                Viral protein:
              </label>
              <select
                id="covid-protein-select"
                value={selectedProtein}
                onChange={(e) => setSelectedProtein(e.target.value)}
                className="hpi-field !w-auto !py-1.5 font-mono text-xs font-semibold"
              >
                {covidProteins.map((prot) => (
                  <option key={prot} value={prot}>
                    {prot}
                  </option>
                ))}
              </select>

              <span className="font-mono text-xs text-[var(--muted)]">
                {loading
                  ? "Loading…"
                  : `${filteredRows.length.toLocaleString()} of ${rows.length.toLocaleString()} human targets`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <search>
                <label htmlFor="covid-gene-filter" className="visually-hidden">
                  Filter SARS-CoV-2 interactors by UniProt accession or gene symbol
                </label>
                <input
                  id="covid-gene-filter"
                  type="search"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Filter gene symbol or UniProt ID…"
                  className="hpi-field !w-60 !px-3 !py-1.5 text-xs"
                />
              </search>

              <button
                type="button"
                disabled={!rows.length}
                onClick={() => downloadCovidRows(selectedProtein, rows)}
                className="btn-outline !min-h-0 !px-3 !py-1.5 !text-xs"
              >
                Download TSV ({rows.length})
              </button>
            </div>
          </div>

          {error ? (
            <div className="border-l-4 border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm font-medium text-[var(--danger)]">
              {error}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label={`Human interactors for ${selectedProtein}`}
              className="hpi-table-region"
            >
              <table className="hpi-table hpi-table-responsive text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="text-xs font-semibold text-[var(--ink)]">
                    <th className="px-3.5 py-2.5">Human UniProtKB</th>
                    <th className="px-3.5 py-2.5">Gene Symbol</th>
                    <th className="px-3.5 py-2.5">SARS-CoV-2 Bait</th>
                    <th className="px-3.5 py-2.5">Viral Accession</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {previewRows.map((row, idx) => (
                    <tr key={`${row.proteinA}-${row.Gene_Symbol}-${idx}`}>
                      <th scope="row" className="px-3.5 py-2.5 font-mono font-semibold text-[var(--host)]">
                        {row.proteinA ? (
                          <a
                            href={`https://www.uniprot.org/uniprotkb/${encodeURIComponent(row.proteinA)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="underline underline-offset-2"
                          >
                            {row.proteinA}
                          </a>
                        ) : (
                          "—"
                        )}
                      </th>
                      <td data-label="Gene Symbol" className="px-3.5 py-2.5 font-semibold text-[var(--ink)]">
                        {row.Gene_Symbol || "—"}
                      </td>
                      <td data-label="SARS-CoV-2 Bait" className="px-3.5 py-2.5 font-mono text-[var(--pathogen)]">
                        {row.proteinB || selectedProtein}
                      </td>
                      <td data-label="Viral Accession" className="px-3.5 py-2.5 font-mono text-[var(--muted)]">
                        {row.Accession || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filteredRows.length > 200 ? (
            <p className="text-xs text-[var(--muted)]">
              Showing first 200 of {filteredRows.length.toLocaleString()} rows. Use{" "}
              <strong>Download TSV</strong> to export the complete table.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function ResultsPage({ jobId, navigate }) {
  const [job, setJob] = useState(null);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let timerId = null;

    async function poll() {
      try {
        const statusData = await api.getJob(jobId);
        if (!active) return;
        setJob(statusData);

        if (statusData.status === "completed") {
          const resultData = await api.getResults(jobId);
          if (!active) return;
          setRows(Array.isArray(resultData?.rows) ? resultData.rows : Array.isArray(resultData) ? resultData : []);
          return;
        }

        if (statusData.status === "queued" || statusData.status === "running") {
          timerId = window.setTimeout(poll, 3000);
        }
      } catch (pollError) {
        if (active) setError(pollError.message);
      }
    }

    void poll();
    return () => {
      active = false;
      if (timerId) window.clearTimeout(timerId);
    };
  }, [jobId]);

  const modelMeta = modelOptions.find((m) => m.id === job?.model);

  return (
    <div className="space-y-7">
      <PageHeader
        kicker="Prediction Report"
        title={`Job ${jobId}`}
        detail={
          job
            ? `${modelMeta ? `${modelMeta.label} (${modelMeta.tag})` : job.model} · ${
                job.feature === "best" ? "Sensitive" : "Faster"
              } profile · ${job.hostSequenceCount} host × ${job.pathogenSequenceCount} pathogen sequences`
            : "Retrieving prediction job status…"
        }
        actions={
          <>
            {job?.status === "completed" ? (
              <RouteLink
                href={`/network/${encodeURIComponent(jobId)}`}
                navigate={navigate}
                className="btn-primary"
              >
                Open Bipartite Network →
              </RouteLink>
            ) : null}
            <RouteLink href="/submit" navigate={navigate} className="btn-outline">
              New Prediction
            </RouteLink>
          </>
        }
      />

      {error ? (
        <div className="border-l-4 border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm font-medium text-[var(--danger)]">
          {error}
        </div>
      ) : null}

      {job ? (
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-5 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <JobStatusText status={job.status} />
            {" "}
            <span className="text-sm text-[var(--body)]">{job.message}</span>
            {job.stage && job.status !== "completed" ? (
              <span className="font-mono text-[var(--muted)]"> ({job.stage})</span>
            ) : null}
          </div>

          {job.summary ? (
            <div className="flex flex-wrap items-center gap-3 font-mono text-[var(--muted)]">
              <span>
                Positive pairs:{" "}
                <strong className="text-[var(--ink)]">{job.summary.interactionCount ?? rows.length}</strong>
              </span>
              <span className="text-[var(--line-strong)]" aria-hidden="true">·</span>
              <span>
                Interacting hosts:{" "}
                <strong className="text-[var(--host)]">{job.summary.hostProteinCount ?? 0}</strong>
              </span>
              <span className="text-[var(--line-strong)]" aria-hidden="true">·</span>
              <span>
                Interacting pathogens:{" "}
                <strong className="text-[var(--pathogen)]">{job.summary.pathogenProteinCount ?? 0}</strong>
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      {job?.status === "failed" && job.error ? (
        <div className="border-l-4 border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm text-[var(--danger)]">
          {job.error}
        </div>
      ) : null}

      {job?.status === "queued" || job?.status === "running" ? (
        <p className="py-6 text-sm text-[var(--muted)]">
          This page refreshes automatically every 3 seconds until scoring and SwissProt/GO annotation complete.
        </p>
      ) : null}

      {job?.status === "completed" ? <ResultsTable rows={rows} /> : null}
    </div>
  );
}

export function NetworkPage({ jobId, navigate }) {
  const [job, setJob] = useState(null);
  const [network, setNetwork] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [jobData, netData] = await Promise.all([api.getJob(jobId), api.getNetwork(jobId)]);
        if (!active) return;
        setJob(jobData);
        setNetwork(netData);
      } catch (err) {
        if (active) setError(err.message);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [jobId]);

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Bipartite Interactome"
        title={`Interaction network · ${jobId}`}
        detail={
          job
            ? `Model ${job.model} (${job.feature === "best" ? "Sensitive" : "Faster"})`
            : "Loading network topology…"
        }
        actions={
          <RouteLink
            href={`/results/${encodeURIComponent(jobId)}`}
            navigate={navigate}
            className="btn-outline"
          >
            ← Back to Ranked Table
          </RouteLink>
        }
      />

      {error ? (
        <div className="border-l-4 border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm font-medium text-[var(--danger)]">
          {error}
        </div>
      ) : network ? (
        <NetworkGraph
          nodes={network.nodes || []}
          edges={network.edges || []}
          interactions={network.interactions || []}
        />
      ) : (
        <p className="py-8 text-sm text-[var(--muted)]">Loading Cytoscape network…</p>
      )}
    </div>
  );
}

export function NotFoundPage({ navigate }) {
  return (
    <div className="space-y-4 py-12">
      <p className="sci-kicker">404</p>
      <h1 className="font-display text-2xl font-bold text-[var(--ink)]">Page not found</h1>
      <p className="max-w-lg text-sm text-[var(--muted)]">
        The requested deepHPI route does not exist. Return to the overview or launch a new
        host–pathogen interaction prediction.
      </p>
      <div className="flex gap-3 pt-2">
        <RouteLink href="/" navigate={navigate} className="btn-primary">
          Overview
        </RouteLink>
        <RouteLink href="/submit" navigate={navigate} className="btn-outline">
          Predict PPI
        </RouteLink>
      </div>
    </div>
  );
}
