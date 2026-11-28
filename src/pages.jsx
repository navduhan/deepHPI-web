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
          <p className="mt-2 text-[15px] leading-relaxed text-[var(--body)]">{detail}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2.5">{actions}</div> : null}
    </header>
  );
}

function JobStatusText({ status }) {
  const styles = {
    queued: "text-amber-800 bg-amber-50 border border-amber-200",
    running: "text-[var(--host)] bg-[var(--host-soft)] border border-[#b9d9ee]",
    completed: "text-[var(--ok)] bg-[var(--ok-soft)] border border-[#bbf7d0]",
    failed: "text-[var(--danger)] bg-[var(--danger-soft)] border border-[#fecaca]",
  };
  return (
    <span
      className={`rounded-lg px-3 py-1 font-mono text-sm font-semibold capitalize ${
        styles[status] || "border border-[var(--line-strong)] bg-[var(--subtle)] text-[var(--ink)]"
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

export function SubmitPage({ navigate, initialModel, initialDemo = false }) {
  return (
    <SubmissionWorkspace
      navigate={navigate}
      initialModel={initialModel}
      initialDemo={initialDemo}
    />
  );
}

const CAPABILITY_ITEMS = [
  {
    title: "4 Kingdom Models",
    detail: "Plant–Pathogen, Human–Bacteria, Human–Virus & Animal",
  },
  {
    title: "8 CNN Checkpoints",
    detail: "Sensitive & Faster descriptor profiles per model",
  },
  {
    title: "Protein & DNA/RNA",
    detail: "Direct amino acid FASTA or TransDecoder ORF translation",
  },
  {
    title: "Cytoscape + GO",
    detail: "DIAMOND SwissProt hits, GO terms & interactive networks",
  },
];

export function HomePage({ navigate }) {
  return (
    <div className="space-y-9">
      {/* Clean Top Header Row */}
      <section className="flex flex-col justify-between gap-5 border-b border-[var(--line)] pb-7 lg:flex-row lg:items-end">
        <div className="max-w-3xl space-y-2.5">
          <h1 className="font-display text-3xl font-bold leading-[1.16] tracking-tight text-[var(--ink)] sm:text-4xl">
            deepHPI: Host–Pathogen Protein Interaction Prediction
          </h1>
          <p className="text-base leading-relaxed text-[var(--body)]">
            Predict inter-species host–pathogen protein interactions from protein or nucleotide
            FASTA sequences using kingdom-specific 1D-CNNs, SwissProt/GO annotation, and
            interactive Cytoscape networks.
          </p>
        </div>
        <div className="shrink-0">
          <RouteLink href="/submit" navigate={navigate} className="btn-primary">
            Predict Interactions →
          </RouteLink>
        </div>
      </section>

      {/* Rounded 4-Capability Summary Row */}
      <section aria-label="Platform capabilities" className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {CAPABILITY_ITEMS.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-[var(--line-strong)] bg-[var(--subtle)] px-4 py-3.5"
          >
            <p className="font-display text-base font-bold text-[var(--ink)]">{item.title}</p>
            <p className="mt-1 text-sm leading-snug text-[var(--muted)]">{item.detail}</p>
          </div>
        ))}
      </section>

      {/* Rounded 1D-CNN Workflow Card */}
      <section>
        <DeepHpiPipelineSVG />
      </section>

      {/* Rounded Interactive Bipartite Interactome Showcase Card */}
      <section>
        <BipartiteInteractomeSVG
          onSelectModel={(modelCode) =>
            navigate(`/submit?model=${encodeURIComponent(modelCode)}&demo=1`)
          }
        />
      </section>

      {/* Rounded 4-Kingdom Model Table */}
      <section className="space-y-3.5">
        <div>
          <p className="sci-kicker">Trained Kingdom Models</p>
          <h2
            id="home-models-heading"
            className="mt-0.5 font-display text-xl font-bold text-[var(--ink)] sm:text-2xl"
          >
            Host–Pathogen Prediction Models
          </h2>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="home-models-heading"
          className="hpi-table-region"
        >
          <table className="hpi-table hpi-table-responsive text-left text-sm">
            <thead>
              <tr className="text-sm font-semibold text-[var(--ink)]">
                <th className="px-4 py-3.5">Model</th>
                <th className="px-4 py-3.5">Biological Scope</th>
                <th className="px-4 py-3.5">Sensitive Vector</th>
                <th className="px-4 py-3.5">Faster Vector</th>
                <th className="px-4 py-3.5 text-right">Demo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {modelOptions.map((m) => (
                <tr key={m.id}>
                  <th scope="row" className="whitespace-nowrap px-4 py-3.5 font-bold text-[var(--ink)]">
                    {m.label}{" "}
                    <span className="font-mono text-sm font-semibold text-[var(--brand)]">
                      ({m.tag})
                    </span>
                  </th>
                  <td data-label="Biological Scope" className="px-4 py-3.5 text-[var(--body)]">
                    {m.note}
                  </td>
                  <td
                    data-label="Sensitive Vector"
                    className="whitespace-nowrap px-4 py-3.5 font-mono text-sm text-[var(--body)]"
                  >
                    {m.sensitiveDim}
                  </td>
                  <td
                    data-label="Faster Vector"
                    className="whitespace-nowrap px-4 py-3.5 font-mono text-sm text-[var(--muted)]"
                  >
                    {m.fastDim}
                  </td>
                  <td data-label="Demo" className="whitespace-nowrap px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/submit?model=${encodeURIComponent(m.id)}&demo=1`)
                      }
                      className="btn-outline !min-h-0 !border-[var(--brand)] !px-3.5 !py-1.5 !text-sm !text-[var(--brand)] hover:!bg-[var(--brand-soft)]"
                    >
                      Load {m.tag} →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Clean 2-Column Bottom Row: SARS-CoV-2 Atlas + Primary Publication */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--line-strong)] bg-[var(--paper)] p-6">
          <div className="space-y-2">
            <p className="sci-kicker">Curated Reference Interactome</p>
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">
              Human × SARS-CoV-2 Interactome Atlas
            </h2>
            <p className="text-[15px] leading-relaxed text-[var(--body)]">
              Explore curated human cellular interactors across all 27 SARS-CoV-2 viral baits—structural
              (Spike, E, M, N), replicase (nsp1–nsp16), and accessory (ORF3a–ORF10) proteins—with
              gene-symbol filtering, TSV download, and interactive Cytoscape graphs.
            </p>
          </div>

          <div className="mt-5">
            <RouteLink href="/human-covid-ppi" navigate={navigate} className="btn-primary">
              Browse SARS-CoV-2 Atlas →
            </RouteLink>
          </div>
        </div>

        <ManuscriptCitation card />
      </section>
    </div>
  );
}

export function AboutPage({ navigate }) {
  return (
    <div className="space-y-10">
      <PageHeader
        kicker="About deepHPI"
        title="Sequence-based host–pathogen protein interaction platform"
        detail="Overview of the convolutional sequence-descriptor architecture, DIAMOND SwissProt/GO annotation, and interactive network viewer."
        actions={
          <RouteLink href="/submit" navigate={navigate} className="btn-primary">
            Predict PPI →
          </RouteLink>
        }
      />

      <div className="grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4 text-[15px] leading-relaxed text-[var(--body)]">
          {aboutParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </div>

        <figure className="m-0 space-y-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-5">
          <img
            src={withBasePath("/assets/DeepHPI-GA.png")}
            alt="deepHPI graphical overview showing sequence encoding, 1D-CNN inference, and Cytoscape visualization"
            className="w-full rounded-xl bg-white p-2"
          />
          <figcaption className="text-sm leading-relaxed text-[var(--body)]">
            End-to-end deepHPI workflow from dual host–pathogen FASTA cohorts through
            physicochemical descriptor extraction, 1D-CNN classification, SwissProt/GO annotation,
            and Cytoscape network visualization.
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
        kicker="Kingdom Models"
        title="Trained model families & descriptor vector specifications"
        detail="Summary of the four host–pathogen model families and feature vector dimensions across Sensitive and Faster checkpoints."
        actions={
          <RouteLink href="/submit" navigate={navigate} className="btn-primary">
            Predict PPI →
          </RouteLink>
        }
      />

      <div className="grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4 text-[15px] leading-relaxed text-[var(--body)]">
          {datasetParagraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <figure className="m-0 space-y-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-5">
          <img
            src={withBasePath("/assets/DeepHPI_Dataset.png")}
            alt="Curated host-pathogen interaction sources across plant, human, and animal systems"
            className="w-full rounded-xl bg-white p-2"
          />
          <figcaption className="text-sm leading-relaxed text-[var(--body)]">
            Curated host–pathogen interaction sources across plant, human–bacteria, human–virus,
            and animal systems.
          </figcaption>
        </figure>
      </div>

      <section className="space-y-3">
        <h2 id="model-spec-heading" className="font-display text-xl font-bold text-[var(--ink)]">
          Checkpoint Descriptor Dimensions
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="model-spec-heading"
          className="hpi-table-region"
        >
          <table className="hpi-table hpi-table-responsive text-left text-sm">
            <thead>
              <tr className="text-sm font-semibold text-[var(--ink)]">
                <th className="p-4">Code</th>
                <th className="p-4">System</th>
                <th className="p-4">Sensitive Vector</th>
                <th className="p-4">Faster Vector</th>
                <th className="p-4">Target Organisms</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {modelOptions.map((m) => (
                <tr key={m.id}>
                  <th scope="row" className="p-4 font-mono font-bold text-[var(--host)]">
                    {m.tag}
                  </th>
                  <td data-label="System" className="p-4 font-semibold text-[var(--ink)]">
                    {m.label}
                  </td>
                  <td data-label="Sensitive" className="p-4 font-mono text-sm text-[var(--body)]">
                    {m.sensitiveDim}
                  </td>
                  <td data-label="Faster" className="p-4 font-mono text-sm text-[var(--muted)]">
                    {m.fastDim}
                  </td>
                  <td data-label="Target Organisms" className="p-4 text-[var(--body)]">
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
  ["limits", "Submission limits"],
  ["privacy", "Job tokens & retention"],
  ["troubleshooting", "Troubleshooting"],
  ["citation", "Citation"],
];

export function HelpPage({ navigate }) {
  return (
    <div className="space-y-8">
      <PageHeader
        kicker="User Guide"
        title="Input preparation, model selection & output guide"
        detail="Practical instructions for FASTA formatting, nucleotide ORF translation, pairwise TSV filtering, SwissProt/GO results, and Cytoscape visualization."
        actions={
          <RouteLink href="/submit" navigate={navigate} className="btn-primary">
            Predict PPI →
          </RouteLink>
        }
      />

      <div className="grid items-start gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-4 lg:sticky lg:top-20">
          <p className="text-sm font-bold text-[var(--ink)]">On this page</p>
          <nav aria-label="Guide sections" className="mt-2.5">
            <ol className="space-y-1.5 text-sm">
              {helpContents.map(([id, label]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="block rounded-lg px-2.5 py-1 font-medium text-[var(--body)] transition hover:bg-white hover:text-[var(--brand)]"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="min-w-0 divide-y divide-[var(--line)] text-[15px] leading-relaxed text-[var(--body)]">
          <section id="quick-start" className="scroll-mt-20 space-y-3 pb-7">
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
                <strong>Supply Host and Pathogen sequences</strong> via FASTA paste, file upload, or
                UniProtKB / NCBI Protein accession lookup.
              </li>
              <li>
                <strong>Optionally restrict candidate pairs</strong> with a two-column tab-separated
                list (<code className="font-mono">host_id ⇥ pathogen_id</code>), or leave blank for
                all-vs-all evaluation.
              </li>
              <li>
                <strong>Inspect and export results</strong> as TSV/CSV tables alongside interactive
                Cytoscape graphs (PNG and JSON).
              </li>
            </ol>
          </section>

          <section id="sequence-input" className="scroll-mt-20 space-y-3 py-7">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              2. Sequence &amp; ORF formatting
            </h2>
            <p>
              Host and pathogen sequences are entered in separate panes. Every record must start
              with a <code className="font-mono text-[var(--ink)]">&gt;identifier</code> header whose
              first whitespace-delimited token is unique within that input side.
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Protein (AA):</strong> Accepts standard IUPAC amino acids. Each protein must
                contain at least <strong>30 canonical amino acids</strong> for lag-28 autocorrelation
                descriptors (<code className="font-mono">PAAC</code>,{" "}
                <code className="font-mono">APAAC</code>, <code className="font-mono">Moreau–Broto</code>).
              </li>
              <li>
                <strong>Nucleotide (DNA / RNA):</strong> Accepts <code className="font-mono">A, C, G, T, U, N</code>.
                Candidate open reading frames are translated automatically with{" "}
                <code className="font-mono">TransDecoder.LongOrfs</code> before feature extraction.
              </li>
            </ul>
          </section>

          <section id="model-family" className="scroll-mt-20 space-y-2 py-7">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              3. Kingdom model selection
            </h2>
            <p>
              Use <strong>Plant–Pathogen (PP)</strong> for plant hosts and phytopathogens;{" "}
              <strong>Human–Bacteria (HBP)</strong> for bacterial effectors and human host targets;{" "}
              <strong>Human–Virus (HVP)</strong> for viral proteins and human cellular factors; and{" "}
              <strong>Animal–Pathogen (AP)</strong> for vertebrate or veterinary host–pathogen pairs.
            </p>
          </section>

          <section id="prediction-mode" className="scroll-mt-20 space-y-2 py-7">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              4. Sensitive vs. Faster profiles
            </h2>
            <p>
              <strong>Sensitive</strong> executes the complete multi-descriptor stack (<code className="font-mono">252-d</code>{" "}
              for <code className="font-mono">PP</code>; <code className="font-mono">1,230-d</code>{" "}
              for <code className="font-mono">HBP</code>, <code className="font-mono">HVP</code>, and{" "}
              <code className="font-mono">AP</code>). <strong>Faster</strong> uses a compact single-descriptor
              vector (<code className="font-mono">152-d APAAC</code> or{" "}
              <code className="font-mono">686-d Conjoint Triad</code>) for rapid screening.
            </p>
          </section>

          <section id="pairwise" className="scroll-mt-20 space-y-2.5 py-7">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              5. Optional pairwise TSV filter
            </h2>
            <p>
              Leave the pairwise field empty to evaluate every <code className="font-mono">Host × Pathogen</code>{" "}
              combination. To score specific pairs only, provide two tab-separated columns without a
              header row:
            </p>
            <pre className="overflow-x-auto rounded-xl border border-[var(--line-strong)] bg-[var(--subtle)] px-4 py-3 font-mono text-sm text-[var(--ink)]">
              {"host_protein_1\tpathogen_protein_1\nhost_protein_2\tpathogen_protein_3"}
            </pre>
          </section>

          <section id="results" className="scroll-mt-20 space-y-2 py-7">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              6. Ranked report &amp; SwissProt / Gene Ontology annotation
            </h2>
            <p>
              Candidate pairs scoring at or above <code className="font-mono">0.50</code> are ordered
              by descending confidence alongside top DIAMOND SwissProt homologs, organism names, and
              Gene Ontology (GO) terms, with one-click TSV and CSV export.
            </p>
          </section>

          <section id="network" className="scroll-mt-20 space-y-2 py-7">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              7. Cytoscape network
            </h2>
            <p>
              Host targets (blue) and pathogen proteins (burgundy) render as an interactive network
              supporting Force (CoSE), Concentric, Circular, Hierarchy, and Grid layouts plus
              2× PNG and JSON export.
            </p>
          </section>

          <div id="limits" className="scroll-mt-20 py-7">
            <ServiceLimits />
          </div>

          <section id="privacy" className="scroll-mt-20 space-y-2 py-7">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">
              9. Browser-scoped job tokens &amp; 30-day retention
            </h2>
            <p>
              Submitted jobs issue a private access token stored locally in your browser. Revisit
              completed reports from the same browser within 30 days, and download TSV/JSON files for
              long-term archival.
            </p>
          </section>

          <section id="troubleshooting" className="scroll-mt-20 space-y-3 py-7">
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
                <dt className="font-semibold text-[var(--ink)]">Zero predicted interactions</dt>
                <dd className="text-[var(--muted)]">
                  Indicates no submitted candidate pair scored ≥ 0.50 under the selected model and profile.
                </dd>
              </div>
            </dl>
          </section>

          <div id="citation" className="scroll-mt-20 pt-6">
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
            ? `Network: ${selectedProtein}`
            : "Curated SARS-CoV-2 host–pathogen interactions (27 viral baits)"
        }
        detail={
          viewingNetwork
            ? "Interactive Cytoscape graph of human cellular proteins associated with the selected SARS-CoV-2 viral bait."
            : "Select any SARS-CoV-2 structural, replicase, or accessory protein to inspect human host targets, filter gene symbols, download TSV data, or open its network graph."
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
          <p className="py-8 text-sm font-medium text-[var(--muted)]">
            Loading {selectedProtein} interaction network…
          </p>
        ) : error ? (
          <div className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm font-medium text-[var(--danger)]">
            {error}
          </div>
        ) : network?.nodes ? (
          <NetworkGraph
            nodes={network.nodes}
            edges={network.edges}
            interactions={network.interactions}
          />
        ) : (
          <p className="py-8 text-sm font-medium text-[var(--muted)]">
            No network data available for {selectedProtein}.
          </p>
        )
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="covid-protein-select" className="text-sm font-bold text-[var(--ink)]">
                Viral bait:
              </label>
              <select
                id="covid-protein-select"
                value={selectedProtein}
                onChange={(e) => setSelectedProtein(e.target.value)}
                className="hpi-field !w-auto !py-2 font-mono text-sm font-semibold"
              >
                {covidProteins.map((prot) => (
                  <option key={prot} value={prot}>
                    {prot}
                  </option>
                ))}
              </select>

              <span className="font-mono text-sm font-medium text-[var(--muted)]">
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
                  className="hpi-field !w-64 !px-3.5 !py-2 text-sm"
                />
              </search>

              <button
                type="button"
                disabled={!rows.length}
                onClick={() => downloadCovidRows(selectedProtein, rows)}
                className="btn-outline !min-h-0 !px-3.5 !py-2 !text-sm"
              >
                Download TSV ({rows.length})
              </button>
            </div>
          </div>

          {error ? (
            <div className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm font-medium text-[var(--danger)]">
              {error}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label={`Human interactors for ${selectedProtein}`}
              className="hpi-table-region"
            >
              <table className="hpi-table hpi-table-responsive text-left text-sm">
                <thead>
                  <tr className="text-sm font-semibold text-[var(--ink)]">
                    <th className="px-4 py-3">Human UniProtKB</th>
                    <th className="px-4 py-3">Gene Symbol</th>
                    <th className="px-4 py-3">SARS-CoV-2 Bait</th>
                    <th className="px-4 py-3">Viral Accession</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {previewRows.map((row, idx) => (
                    <tr key={`${row.proteinA}-${row.Gene_Symbol}-${idx}`}>
                      <th scope="row" className="px-4 py-3 font-mono font-semibold text-[var(--host)]">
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
                      <td data-label="Gene Symbol" className="px-4 py-3 font-semibold text-[var(--ink)]">
                        {row.Gene_Symbol || "—"}
                      </td>
                      <td data-label="SARS-CoV-2 Bait" className="px-4 py-3 font-mono text-[var(--pathogen)]">
                        {row.proteinB || selectedProtein}
                      </td>
                      <td data-label="Viral Accession" className="px-4 py-3 font-mono text-[var(--muted)]">
                        {row.Accession || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filteredRows.length > 200 ? (
            <p className="text-sm text-[var(--muted)]">
              Showing first 200 of {filteredRows.length.toLocaleString()} rows. Use{" "}
              <strong>Download TSV</strong> to export the complete dataset.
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
                Open Network →
              </RouteLink>
            ) : null}
            <RouteLink href="/submit" navigate={navigate} className="btn-outline">
              New Prediction
            </RouteLink>
          </>
        }
      />

      {error ? (
        <div className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm font-medium text-[var(--danger)]">
          {error}
        </div>
      ) : null}

      {job ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] px-5 py-4 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <JobStatusText status={job.status} />
            <span className="font-medium text-[var(--body)]">{job.message}</span>
            {job.stage && job.status !== "completed" ? (
              <span className="font-mono text-[var(--muted)]">({job.stage})</span>
            ) : null}
          </div>

          {job.summary ? (
            <div className="flex flex-wrap items-center gap-3 font-mono text-sm text-[var(--muted)]">
              <span>
                Positive pairs:{" "}
                <strong className="text-[var(--ink)]">{job.summary.interactionCount ?? rows.length}</strong>
              </span>
              <span className="text-[var(--line-strong)]" aria-hidden="true">·</span>
              <span>
                Hosts:{" "}
                <strong className="text-[var(--host)]">{job.summary.hostProteinCount ?? 0}</strong>
              </span>
              <span className="text-[var(--line-strong)]" aria-hidden="true">·</span>
              <span>
                Pathogens:{" "}
                <strong className="text-[var(--pathogen)]">{job.summary.pathogenProteinCount ?? 0}</strong>
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      {job?.status === "failed" && job.error ? (
        <div className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm font-medium text-[var(--danger)]">
          {job.error}
        </div>
      ) : null}

      {job?.status === "queued" || job?.status === "running" ? (
        <p className="py-4 text-sm font-medium text-[var(--muted)]">
          Refreshing automatically every 3 seconds until scoring and SwissProt/GO annotation complete.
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
        kicker="Interaction Network"
        title={`Network · ${jobId}`}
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
        <div className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] p-4 text-sm font-medium text-[var(--danger)]">
          {error}
        </div>
      ) : network ? (
        <NetworkGraph
          nodes={network.nodes || []}
          edges={network.edges || []}
          interactions={network.interactions || []}
        />
      ) : (
        <p className="py-8 text-sm font-medium text-[var(--muted)]">Loading Cytoscape network…</p>
      )}
    </div>
  );
}

export function NotFoundPage({ navigate }) {
  return (
    <div className="rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-8">
      <p className="sci-kicker">404</p>
      <h1 className="mt-1 font-display text-2xl font-bold text-[var(--ink)]">Page not found</h1>
      <p className="mt-2 max-w-lg text-[15px] text-[var(--body)]">
        The requested deepHPI route does not exist. Return to the overview or start a new
        host–pathogen interaction prediction.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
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
