import { useState } from "react";

const SYSTEMS = [
  {
    id: "HVP",
    code: "HVP",
    title: "Human–Virus",
    caption: "SARS-CoV-2 viral proteins targeting human entry, mitochondrial, and RNA-granule hubs",
    vectorSpec: "1,230-d Sensitive · 686-d Faster",
    pathogens: [
      { name: "Spike (S)", role: "Surface glycoprotein" },
      { name: "ORF9b", role: "IFN antagonist" },
      { name: "Nsp1", role: "Host shutoff factor" },
      { name: "Nucleocapsid", role: "RNA packaging" },
    ],
    hosts: [
      { name: "ACE2", role: "Plasma membrane receptor" },
      { name: "TOM70", role: "Mitochondrial import" },
      { name: "EIF3G", role: "40S translation initiation" },
      { name: "G3BP1", role: "Stress-granule scaffold" },
    ],
    edges: [
      [0, 0, "0.98"],
      [1, 1, "0.95"],
      [1, 2, "0.84"],
      [2, 2, "0.93"],
      [3, 3, "0.91"],
      [3, 0, "0.76"],
    ],
  },
  {
    id: "HBP",
    code: "HBP",
    title: "Human–Bacteria",
    caption: "Secreted bacterial effectors targeting human kinase, phosphatase, and endosomal hubs",
    vectorSpec: "1,230-d Sensitive · 686-d Faster",
    pathogens: [
      { name: "SopB", role: "Phosphoinositide phosphatase" },
      { name: "IpgD", role: "Membrane ruffling effector" },
      { name: "YopJ", role: "MAPK acetyltransferase" },
      { name: "CagA", role: "T4SS signaling scaffold" },
    ],
    hosts: [
      { name: "AKT1", role: "Survival protein kinase" },
      { name: "MAP2K1", role: "ERK signaling cascade" },
      { name: "SHP2", role: "Tyrosine phosphatase" },
      { name: "RAB5A", role: "Early endosome GTPase" },
    ],
    edges: [
      [0, 0, "0.96"],
      [0, 3, "0.87"],
      [1, 0, "0.89"],
      [2, 1, "0.94"],
      [3, 2, "0.97"],
      [3, 1, "0.81"],
    ],
  },
  {
    id: "PP",
    code: "PP",
    title: "Plant–Pathogen",
    caption: "Phytopathogen effectors targeting plant pattern-recognition and defense kinase hubs",
    vectorSpec: "252-d Sensitive · 152-d Faster",
    pathogens: [
      { name: "HopO1-1", role: "ADP-ribosyltransferase" },
      { name: "HopF3", role: "PAMP signaling suppressor" },
      { name: "AvrPtoB", role: "E3 ubiquitin ligase" },
      { name: "XopQ", role: "14-3-3 binding effector" },
    ],
    hosts: [
      { name: "RIN4", role: "Immune guard hub" },
      { name: "BAK1", role: "LRR receptor co-kinase" },
      { name: "MPK4", role: "Defense MAP kinase" },
      { name: "TFT1", role: "14-3-3 regulatory protein" },
    ],
    edges: [
      [0, 0, "0.95"],
      [1, 1, "0.91"],
      [1, 2, "0.83"],
      [2, 1, "0.96"],
      [2, 0, "0.86"],
      [3, 3, "0.93"],
    ],
  },
  {
    id: "AP",
    code: "AP",
    title: "Animal–Pathogen",
    caption: "Zoonotic and veterinary pathogen adhesins and effectors across vertebrate hosts",
    vectorSpec: "1,230-d Sensitive · 686-d Faster",
    pathogens: [
      { name: "InlA", role: "Internalin adhesin" },
      { name: "OmpA", role: "Outer membrane porin" },
      { name: "EspF", role: "Tight-junction effector" },
      { name: "PldA", role: "Phospholipase virulence" },
    ],
    hosts: [
      { name: "CDH1", role: "Epithelial E-cadherin" },
      { name: "TLR2", role: "Innate pattern receptor" },
      { name: "TJP1", role: "Tight-junction ZO-1" },
      { name: "STAT3", role: "Cytokine transcription" },
    ],
    edges: [
      [0, 0, "0.97"],
      [1, 1, "0.92"],
      [2, 2, "0.94"],
      [2, 0, "0.79"],
      [3, 3, "0.88"],
      [1, 3, "0.82"],
    ],
  },
];

const NODE_Y = [80, 138, 196, 254];

export function BipartiteInteractomeSVG({ onSelectModel }) {
  const [activeId, setActiveId] = useState("HVP");
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const active = SYSTEMS.find((item) => item.id === activeId) || SYSTEMS[0];
  const activeTabId = `network-tab-${active.id}`;

  return (
    <figure className="m-0 rounded-2xl border border-[var(--line-strong)] bg-[var(--paper)] p-5 sm:p-6">
      {/* Header + Rounded Kingdom Pill Tabs */}
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--line)] pb-4 lg:flex-row lg:items-end">
        <div>
          <p className="sci-kicker">Interaction Examples</p>
          <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
            Representative Host–Pathogen Networks
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            <span className="font-bold text-[var(--ink)]">{active.title}</span>
            <span className="mx-1.5 text-[var(--line-strong)]" aria-hidden="true">·</span>
            <span className="font-mono">{active.vectorSpec}</span>
          </p>
        </div>

        <div
          className="flex items-center gap-2 overflow-x-auto"
          role="tablist"
          aria-label="Inspect kingdom interaction topology"
        >
          {SYSTEMS.map((sys) => {
            const selected = sys.id === activeId;
            return (
              <button
                key={sys.id}
                id={`network-tab-${sys.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveId(sys.id);
                  setHoveredEdge(null);
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border-2 px-3.5 py-1.5 text-sm font-semibold transition ${
                  selected
                    ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                    : "border-[var(--line-strong)] bg-[var(--subtle)] text-[var(--ink)] hover:border-[var(--brand)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    selected ? "bg-white" : "bg-[var(--field-border)]"
                  }`}
                />
                <span>{sys.code}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bipartite Network Figure */}
      <div role="tabpanel" aria-labelledby={activeTabId}>
        <svg
          viewBox="0 0 680 296"
          className="mt-3 h-auto w-full select-none"
          role="img"
          aria-label={`Representative host-pathogen interaction network for ${active.title}`}
        >
          {/* Rounded Host-Pathogen Interface Zone */}
          <rect
            x="304"
            y="38"
            width="72"
            height="242"
            rx="8"
            fill="#f6f6f9"
            stroke="#dedee4"
            strokeWidth="1"
          />

          {/* Column Headings */}
          <text x="206" y="24" textAnchor="end" fontSize="12.5" fontWeight="700" fill="#8b1e3f">
            Pathogen proteins
          </text>
          <text x="340" y="24" textAnchor="middle" fontSize="12" fontWeight="600" fill="#24242e">
            Predicted interface
          </text>
          <text x="474" y="24" textAnchor="start" fontSize="12.5" fontWeight="700" fill="#1d6fa5">
            Host cellular targets
          </text>

          {/* Bipartite Interaction Arcs */}
          {active.edges.map(([pIdx, hIdx, prob], idx) => {
            const y1 = NODE_Y[pIdx];
            const y2 = NODE_Y[hIdx];
            const score = Number(prob);
            const isHovered = hoveredEdge === idx;
            const midY = (y1 + y2) / 2;

            return (
              <g
                key={`${active.id}-${pIdx}-${hIdx}`}
                onMouseEnter={() => setHoveredEdge(idx)}
                onMouseLeave={() => setHoveredEdge(null)}
                className="svg-interactive"
              >
                <path
                  d={`M 230 ${y1} C 298 ${y1}, 382 ${y2}, 450 ${y2}`}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="14"
                />
                <path
                  d={`M 230 ${y1} C 298 ${y1}, 382 ${y2}, 450 ${y2}`}
                  fill="none"
                  stroke={isHovered ? "#141418" : score >= 0.9 ? "#8b1e3f" : "#686876"}
                  strokeOpacity={isHovered ? 1 : score >= 0.9 ? 0.72 : 0.5}
                  strokeWidth={isHovered ? "2.8" : score >= 0.9 ? "2.1" : "1.4"}
                />
                {(isHovered || idx === 0) && (
                  <g transform={`translate(340, ${midY})`}>
                    <rect
                      x="-24"
                      y="-10"
                      width="48"
                      height="20"
                      rx="7"
                      fill="#ffffff"
                      stroke={isHovered ? "#141418" : "#686876"}
                      strokeWidth="1.2"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      fill="#141418"
                    >
                      {prob}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Pathogen Circular Nodes (Left) */}
          {active.pathogens.map((node, idx) => {
            const cy = NODE_Y[idx];
            return (
              <g key={node.name}>
                <circle cx="224" cy={cy} r="7.5" fill="#8b1e3f" stroke="#ffffff" strokeWidth="2" />
                <circle cx="224" cy={cy} r="11" fill="none" stroke="#8b1e3f" strokeOpacity="0.28" strokeWidth="1" />
                <text x="206" y={cy - 2} textAnchor="end" fontSize="13" fontWeight="700" fill="#141418">
                  {node.name}
                </text>
                <text x="206" y={cy + 14} textAnchor="end" fontSize="11.5" fontWeight="500" fill="#24242e">
                  {node.role}
                </text>
              </g>
            );
          })}

          {/* Host Circular Nodes (Right) */}
          {active.hosts.map((node, idx) => {
            const cy = NODE_Y[idx];
            return (
              <g key={node.name}>
                <circle cx="456" cy={cy} r="7.5" fill="#1d6fa5" stroke="#ffffff" strokeWidth="2" />
                <circle cx="456" cy={cy} r="11" fill="none" stroke="#1d6fa5" strokeOpacity="0.28" strokeWidth="1" />
                <text x="474" y={cy - 2} textAnchor="start" fontSize="13" fontWeight="700" fill="#141418">
                  {node.name}
                </text>
                <text x="474" y={cy + 14} textAnchor="start" fontSize="11.5" fontWeight="500" fill="#24242e">
                  {node.role}
                </text>
              </g>
            );
          })}
        </svg>

        <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-3.5 text-sm text-[var(--body)]">
          <span>
            {active.caption}. Hover any edge to inspect predicted probability (<span className="font-mono font-semibold">P ≥ 0.50</span>).
          </span>
          {onSelectModel ? (
            <button
              type="button"
              onClick={() => onSelectModel(active.id)}
              className="btn-outline !min-h-0 !border-[var(--brand)] !px-3.5 !py-1.5 !text-sm !text-[var(--brand)] hover:!bg-[var(--brand-soft)]"
            >
              Load {active.code} Example →
            </button>
          ) : null}
        </figcaption>
      </div>
    </figure>
  );
}
