import { useState } from "react";

export function DeepHpiPipelineSVG() {
  const [mode, setMode] = useState("best");
  const isSensitive = mode === "best";

  return (
    <figure className="m-0">
      <div className="flex flex-col justify-between gap-2 pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="sci-kicker">Computational Methodology</p>
          <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
            Sequence-to-interactome 1D convolutional neural network workflow
          </h2>
        </div>

        <div
          className="inline-flex items-center gap-4 text-xs"
          role="group"
          aria-label="Inspect Sensitive or Faster descriptor dimensions"
        >
          <span className="text-[var(--muted)]">Feature vector profile:</span>
          <button
            type="button"
            aria-pressed={isSensitive}
            onClick={() => setMode("best")}
            className={`border-b-2 pb-0.5 font-semibold transition ${
              isSensitive
                ? "border-[var(--brand)] text-[var(--brand)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            Sensitive
          </button>
          <button
            type="button"
            aria-pressed={!isSensitive}
            onClick={() => setMode("fast")}
            className={`border-b-2 pb-0.5 font-semibold transition ${
              !isSensitive
                ? "border-[var(--brand)] text-[var(--brand)]"
                : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]"
            }`}
          >
            Faster
          </button>
        </div>
      </div>

      {/* Open Textbook-Style Architecture Diagram (no boxed UI cards inside SVG) */}
      <div className="border-y border-[var(--line)] py-4">
        <svg
          viewBox="0 0 1040 196"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Five-stage DeepHPI architecture from FASTA sequences to Cytoscape network"
        >
          {/* Step Labels */}
          {[
            [92, "1. Sequence cohorts"],
            [302, "2. Physicochemical encoding"],
            [528, "3. Pairwise concatenation"],
            [738, "4. 1D-CNN classifier"],
            [938, "5. Annotated interactome"],
          ].map(([cx, title]) => (
            <text
              key={title}
              x={cx}
              y="18"
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#334155"
            >
              {title}
            </text>
          ))}

          {/* Stage 1: Clean Sequence Strands */}
          <text x="18" y="62" fontSize="11" fontWeight="600" fill="#1d6fa5">
            &gt;Host FASTA
          </text>
          <line x1="18" y1="73" x2="162" y2="73" stroke="#1d6fa5" strokeWidth="3" strokeLinecap="round" />
          {[28, 46, 64, 82, 100, 118, 136, 152].map((tick) => (
            <line key={`h-${tick}`} x1={tick} y1="68" x2={tick} y2="78" stroke="#1d6fa5" strokeWidth="1.3" />
          ))}
          <text x="18" y="93" fontSize="10" fill="#71717a">
            Protein (≥30 aa) or ORF
          </text>

          <text x="18" y="132" fontSize="11" fontWeight="600" fill="#8b1e3f">
            &gt;Pathogen FASTA
          </text>
          <line x1="18" y1="143" x2="162" y2="143" stroke="#8b1e3f" strokeWidth="3" strokeLinecap="round" />
          {[28, 46, 64, 82, 100, 118, 136, 152].map((tick) => (
            <line key={`p-${tick}`} x1={tick} y1="138" x2={tick} y2="148" stroke="#8b1e3f" strokeWidth="1.3" />
          ))}
          <text x="18" y="163" fontSize="10" fill="#71717a">
            All-vs-all or TSV pairs
          </text>

          {/* Connectors 1 -> 2 */}
          <path d="M 172 73 C 192 73, 194 98, 212 98" fill="none" stroke="#a1a1aa" strokeWidth="1.4" />
          <path d="M 172 143 C 192 143, 194 114, 212 114" fill="none" stroke="#a1a1aa" strokeWidth="1.4" />
          <polygon points="212,94 219,98 212,102" fill="#a1a1aa" />
          <polygon points="212,110 219,114 212,118" fill="#a1a1aa" />

          {/* Stage 2: Descriptor Spectrum Tracks (clean horizontal bars, not boxes) */}
          {[
            { name: "PAAC", dim: "48-d", y: 52, on: isSensitive },
            { name: "CTDC + CTDT", dim: "78-d · PP", y: 80, on: isSensitive },
            { name: "Moreau–Broto", dim: "224-d", y: 108, on: isSensitive },
            { name: "Conjoint Triad", dim: "343-d", y: 136, on: true },
            { name: "APAAC", dim: "76-d · PP", y: 164, on: !isSensitive },
          ].map((track) => (
            <g key={track.name} opacity={track.on ? 1 : 0.35}>
              <line
                x1="224"
                y1={track.y}
                x2="250"
                y2={track.y}
                stroke={track.on ? "#8b1e3f" : "#d4d4d8"}
                strokeWidth="5"
                strokeLinecap="round"
              />
              <text x="258" y={track.y + 4} fontSize="10.2" fontWeight="600" fill="#18181b">
                {track.name}
              </text>
              <text
                x="402"
                y={track.y + 4}
                textAnchor="end"
                fontSize="9.5"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#71717a"
              >
                {track.dim}
              </text>
            </g>
          ))}

          {/* Connector 2 -> 3 */}
          <line x1="412" y1="108" x2="438" y2="108" stroke="#a1a1aa" strokeWidth="1.4" />
          <polygon points="438,104 445,108 438,112" fill="#a1a1aa" />

          {/* Stage 3: Concatenated 1D Feature Vector */}
          <text
            x="528"
            y="68"
            textAnchor="middle"
            fontSize="10.5"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill="#3f3f46"
          >
            x = [ v_host ‖ v_pathogen ]
          </text>

          {/* Clean segmented vector bar */}
          <rect x="454" y="84" width="74" height="18" rx="2" fill="#1d6fa5" />
          <rect x="528" y="84" width="74" height="18" rx="2" fill="#8b1e3f" />
          {[472, 490, 508, 546, 564, 582].map((vx) => (
            <line
              key={vx}
              x1={vx}
              y1="84"
              x2={vx}
              y2="102"
              stroke="#ffffff"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
          ))}

          {/* Sliding kernel bracket */}
          <path d="M 504 110 L 504 116 L 552 116 L 552 110" fill="none" stroke="#52525b" strokeWidth="1.3" />
          <text x="528" y="132" textAnchor="middle" fontSize="10" fontWeight="600" fill="#8b1e3f">
            {isSensitive ? "1,230-d (PP: 252-d)" : "686-d (PP: 152-d)"}
          </text>
          <text x="528" y="148" textAnchor="middle" fontSize="9.5" fill="#71717a">
            1D convolutional kernel
          </text>

          {/* Connector 3 -> 4 */}
          <line x1="614" y1="108" x2="648" y2="108" stroke="#a1a1aa" strokeWidth="1.4" />
          <polygon points="648,104 655,108 648,112" fill="#a1a1aa" />

          {/* Stage 4: Tapered Feature Maps + Sigmoid Node (classic architecture figure) */}
          <rect x="668" y="50" width="14" height="116" rx="2" fill="#fce7ef" stroke="#8b1e3f" strokeWidth="1.2" />
          <rect x="694" y="64" width="14" height="88" rx="2" fill="#fce7ef" stroke="#8b1e3f" strokeWidth="1.2" />
          <rect x="720" y="78" width="14" height="60" rx="2" fill="#e0f2fe" stroke="#1d6fa5" strokeWidth="1.2" />

          {/* Dense connections into probability neuron */}
          <line x1="734" y1="86" x2="774" y2="108" stroke="#a1a1aa" strokeWidth="1" />
          <line x1="734" y1="108" x2="774" y2="108" stroke="#a1a1aa" strokeWidth="1" />
          <line x1="734" y1="130" x2="774" y2="108" stroke="#a1a1aa" strokeWidth="1" />
          <circle cx="788" cy="108" r="15" fill="#ffffff" stroke="#8b1e3f" strokeWidth="1.6" />
          <text
            x="788"
            y="112"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill="#8b1e3f"
          >
            σ(z)
          </text>
          <text x="736" y="182" textAnchor="middle" fontSize="9.5" fill="#71717a">
            Conv1D → MaxPool → Dense (P ≥ 0.50)
          </text>

          {/* Connector 4 -> 5 */}
          <line x1="808" y1="108" x2="846" y2="108" stroke="#a1a1aa" strokeWidth="1.4" />
          <polygon points="846,104 853,108 846,112" fill="#a1a1aa" />

          {/* Stage 5: Mini Bipartite Network + Annotation Summary */}
          <g transform="translate(866, 48)">
            <line x1="16" y1="18" x2="64" y2="18" stroke="#8b1e3f" strokeWidth="1.5" />
            <line x1="16" y1="18" x2="64" y2="48" stroke="#a1a1aa" strokeWidth="1.2" />
            <line x1="16" y1="48" x2="64" y2="48" stroke="#8b1e3f" strokeWidth="1.5" />
            <line x1="16" y1="78" x2="64" y2="48" stroke="#a1a1aa" strokeWidth="1.2" />
            <line x1="16" y1="78" x2="64" y2="78" stroke="#8b1e3f" strokeWidth="1.5" />
            {[18, 48, 78].map((ny) => (
              <g key={ny}>
                <circle cx="16" cy={ny} r="5" fill="#8b1e3f" />
                <circle cx="64" cy={ny} r="5" fill="#1d6fa5" />
              </g>
            ))}
            <text x="80" y="24" fontSize="10.5" fontWeight="600" fill="#18181b">
              Ranked TSV/CSV
            </text>
            <text x="80" y="52" fontSize="10.5" fontWeight="600" fill="#18181b">
              SwissProt &amp; GO
            </text>
            <text x="80" y="80" fontSize="10.5" fontWeight="600" fill="#18181b">
              Cytoscape graph
            </text>
          </g>
        </svg>
      </div>
    </figure>
  );
}
