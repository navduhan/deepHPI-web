import { useState } from "react";

const SYSTEMS = [
  {
    id: "HVP",
    code: "HVP",
    title: "Human–Virus",
    caption: "SARS-CoV-2 viral proteins targeting human entry, mitochondrial & RNA-granule hubs",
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
    caption: "Type III/IV secreted bacterial effectors hijacking human kinase & vesicular pathways",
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
    caption: "Phytopathogen secreted effectors targeting plant pattern-recognition & immune hubs",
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
    caption: "Zoonotic and veterinary pathogen surface adhesins & effectors across vertebrate hosts",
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

const NODE_Y = [78, 134, 190, 246];

export function BipartiteInteractomeSVG({ onSelectModel }) {
  const [activeId, setActiveId] = useState("HVP");
  const [hoveredEdge, setHoveredEdge] = useState(null);
  const active = SYSTEMS.find((item) => item.id === activeId) || SYSTEMS[0];

  return (
    <figure className="m-0">
      {/* Clean Underline Kingdom Tabs (no squared button boxes) */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)]"
        role="tablist"
        aria-label="Inspect kingdom interaction topology"
      >
        <div className="flex flex-wrap gap-4">
          {SYSTEMS.map((sys) => {
            const selected = sys.id === activeId;
            return (
              <button
                key={sys.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setActiveId(sys.id);
                  setHoveredEdge(null);
                }}
                className={`-mb-px border-b-2 pb-2.5 text-xs font-semibold transition ${
                  selected
                    ? "border-[var(--brand)] text-[var(--brand)]"
                    : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                {sys.title} <span className="font-mono text-[11px] opacity-75">({sys.code})</span>
              </button>
            );
          })}
        </div>
        <span className="pb-2 font-mono text-[11px] text-[var(--muted)]">{active.vectorSpec}</span>
      </div>

      {/* Open, Unboxed Bipartite Network Figure on Pure White */}
      <svg
        viewBox="0 0 660 288"
        className="mt-2 h-auto w-full select-none"
        role="img"
        aria-label={`Representative bipartite host-pathogen interaction graph for ${active.title}`}
      >
        {/* Subtle Host-Pathogen Interface Zone (no outer card frame) */}
        <rect x="296" y="34" width="68" height="236" fill="#fafaf9" />
        <line
          x1="296"
          y1="34"
          x2="296"
          y2="270"
          stroke="#d4d4d8"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <line
          x1="364"
          y1="34"
          x2="364"
          y2="270"
          stroke="#d4d4d8"
          strokeWidth="1"
          strokeDasharray="4 4"
        />

        {/* Column Headings */}
        <text x="206" y="24" textAnchor="end" fontSize="11" fontWeight="600" fill="#8b1e3f">
          Pathogen proteins
        </text>
        <text x="330" y="24" textAnchor="middle" fontSize="10.5" fontWeight="500" fill="#71717a">
          Predicted interface
        </text>
        <text x="454" y="24" textAnchor="start" fontSize="11" fontWeight="600" fill="#1d6fa5">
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
              {/* Wide invisible hit stroke for smooth pointer inspection */}
              <path
                d={`M 226 ${y1} C 292 ${y1}, 368 ${y2}, 434 ${y2}`}
                fill="none"
                stroke="transparent"
                strokeWidth="12"
              />
              <path
                d={`M 226 ${y1} C 292 ${y1}, 368 ${y2}, 434 ${y2}`}
                fill="none"
                stroke={isHovered ? "#18181b" : score >= 0.9 ? "#8b1e3f" : "#a1a1aa"}
                strokeOpacity={isHovered ? 1 : score >= 0.9 ? 0.68 : 0.45}
                strokeWidth={isHovered ? "2.6" : score >= 0.9 ? "2" : "1.25"}
              />
              {(isHovered || idx === 0) && (
                <g transform={`translate(330, ${midY})`}>
                  <rect
                    x="-22"
                    y="-9"
                    width="44"
                    height="17"
                    rx="8.5"
                    fill="#ffffff"
                    stroke={isHovered ? "#0f172a" : "#cbd5e1"}
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill="#0f172a"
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
              <circle cx="220" cy={cy} r="7" fill="#8b1e3f" stroke="#ffffff" strokeWidth="2" />
              <circle cx="220" cy={cy} r="10.5" fill="none" stroke="#8b1e3f" strokeOpacity="0.24" strokeWidth="1" />
              <text x="202" y={cy - 1} textAnchor="end" fontSize="12" fontWeight="600" fill="#18181b">
                {node.name}
              </text>
              <text x="202" y={cy + 13} textAnchor="end" fontSize="10" fill="#71717a">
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
              <circle cx="440" cy={cy} r="7" fill="#1d6fa5" stroke="#ffffff" strokeWidth="2" />
              <circle cx="440" cy={cy} r="10.5" fill="none" stroke="#1d6fa5" strokeOpacity="0.24" strokeWidth="1" />
              <text x="458" y={cy - 1} textAnchor="start" fontSize="12" fontWeight="600" fill="#18181b">
                {node.name}
              </text>
              <text x="458" y={cy + 13} textAnchor="start" fontSize="10" fill="#71717a">
                {node.role}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Clean Journal-Style Figure Caption */}
      <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-3 border-t border-[var(--line)] pt-2.5 text-xs text-[var(--muted)]">
        <span>
          <strong className="font-semibold text-[var(--ink)]">Figure 1.</strong> {active.caption}. Hover any edge to inspect predicted probability (<span className="font-mono">P ≥ 0.50</span>).
        </span>
        {onSelectModel ? (
          <button
            type="button"
            onClick={() => onSelectModel(active.id)}
            className="shrink-0 font-semibold text-[var(--brand)] hover:underline"
          >
            Load {active.code} demo in workbench →
          </button>
        ) : null}
      </figcaption>
    </figure>
  );
}
