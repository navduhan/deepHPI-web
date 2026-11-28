import { useState } from "react";

export function DeepHpiPipelineSVG() {
  const [mode, setMode] = useState("best");
  const isSensitive = mode === "best";

  return (
    <figure className="m-0 rounded-2xl border border-[var(--line-strong)] bg-[var(--paper)] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 pb-4 sm:flex-row sm:items-center">
        <div>
          <p className="sci-kicker">Prediction Architecture</p>
          <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
            Sequence-to-Interactome 1D-CNN Workflow
          </h2>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-2 text-sm"
          role="group"
          aria-label="Inspect Sensitive or Faster descriptor dimensions"
        >
          <span className="font-medium text-[var(--muted)]">Profile:</span>
          <button
            type="button"
            aria-pressed={isSensitive}
            onClick={() => setMode("best")}
            className={`rounded-lg border-2 px-3.5 py-1.5 text-sm font-semibold transition ${
              isSensitive
                ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                : "border-[var(--line-strong)] bg-[var(--subtle)] text-[var(--ink)] hover:border-[var(--brand)]"
            }`}
          >
            Sensitive
          </button>
          <button
            type="button"
            aria-pressed={!isSensitive}
            onClick={() => setMode("fast")}
            className={`rounded-lg border-2 px-3.5 py-1.5 text-sm font-semibold transition ${
              !isSensitive
                ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                : "border-[var(--line-strong)] bg-[var(--subtle)] text-[var(--ink)] hover:border-[var(--brand)]"
            }`}
          >
            Faster
          </button>
        </div>
      </div>

      {/* Rounded Pipeline Diagram Frame */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--subtle)] p-3 sm:p-4">
        <svg
          viewBox="0 0 1060 208"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Five-stage deepHPI architecture from FASTA sequences to Cytoscape network"
        >
          {/* Step Labels */}
          {[
            [92, "1. FASTA Inputs"],
            [316, "2. Sequence Descriptors"],
            [546, "3. Pairwise Vector"],
            [752, "4. 1D-CNN Classifier"],
            [958, "5. Annotated Network"],
          ].map(([cx, title]) => (
            <text
              key={title}
              x={cx}
              y="22"
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill="#141418"
            >
              {title}
            </text>
          ))}

          {/* Stage 1: Clean Sequence Strands */}
          <text x="18" y="66" fontSize="12" fontWeight="700" fill="#1d6fa5">
            &gt;Host FASTA
          </text>
          <line x1="18" y1="78" x2="164" y2="78" stroke="#1d6fa5" strokeWidth="3.2" strokeLinecap="round" />
          {[28, 46, 64, 82, 100, 118, 136, 154].map((tick) => (
            <line key={`h-${tick}`} x1={tick} y1="73" x2={tick} y2="83" stroke="#1d6fa5" strokeWidth="1.4" />
          ))}
          <text x="18" y="99" fontSize="11" fontWeight="500" fill="#24242e">
            Protein (≥30 aa) or ORF
          </text>

          <text x="18" y="138" fontSize="12" fontWeight="700" fill="#8b1e3f">
            &gt;Pathogen FASTA
          </text>
          <line x1="18" y1="150" x2="164" y2="150" stroke="#8b1e3f" strokeWidth="3.2" strokeLinecap="round" />
          {[28, 46, 64, 82, 100, 118, 136, 154].map((tick) => (
            <line key={`p-${tick}`} x1={tick} y1="145" x2={tick} y2="155" stroke="#8b1e3f" strokeWidth="1.4" />
          ))}
          <text x="18" y="171" fontSize="11" fontWeight="500" fill="#24242e">
            All-vs-all or TSV pairs
          </text>

          {/* Connectors 1 -> 2 */}
          <path d="M 174 78 C 194 78, 196 102, 214 102" fill="none" stroke="#686876" strokeWidth="1.5" />
          <path d="M 174 150 C 194 150, 196 118, 214 118" fill="none" stroke="#686876" strokeWidth="1.5" />
          <polygon points="214,98 221,102 214,106" fill="#686876" />
          <polygon points="214,114 221,118 214,122" fill="#686876" />

          {/* Stage 2: Descriptor Spectrum Tracks */}
          {[
            { name: "PAAC", dim: "48-d", y: 56, on: isSensitive },
            { name: "CTDC + CTDT", dim: "78-d · PP", y: 85, on: isSensitive },
            { name: "Moreau–Broto", dim: "224-d", y: 114, on: isSensitive },
            { name: "Conjoint Triad", dim: "343-d", y: 143, on: true },
            { name: "APAAC", dim: "76-d · PP", y: 172, on: !isSensitive },
          ].map((track) => (
            <g key={track.name} opacity={track.on ? 1 : 0.42}>
              <rect
                x="226"
                y={track.y - 5}
                width="24"
                height="10"
                rx="5"
                fill={track.on ? "#8b1e3f" : "#b4b4c0"}
              />
              <text x="258" y={track.y + 4} fontSize="11.5" fontWeight="600" fill="#141418">
                {track.name}
              </text>
              <text
                x="416"
                y={track.y + 4}
                textAnchor="end"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fill="#24242e"
              >
                {track.dim}
              </text>
            </g>
          ))}

          {/* Connector 2 -> 3 */}
          <line x1="426" y1="114" x2="454" y2="114" stroke="#686876" strokeWidth="1.5" />
          <polygon points="454,110 461,114 454,118" fill="#686876" />

          {/* Stage 3: Concatenated 1D Feature Vector */}
          <text
            x="546"
            y="72"
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill="#1c1c22"
          >
            x = [ v_host ‖ v_pathogen ]
          </text>

          <rect x="468" y="86" width="156" height="24" rx="6" fill="#ffffff" stroke="#686876" strokeWidth="1" />
          <rect x="471" y="89" width="74" height="18" rx="5" fill="#1d6fa5" />
          <rect x="547" y="89" width="74" height="18" rx="5" fill="#8b1e3f" />
          {[490, 509, 528, 566, 585, 604].map((vx) => (
            <line
              key={vx}
              x1={vx}
              y1="89"
              x2={vx}
              y2="107"
              stroke="#ffffff"
              strokeOpacity="0.4"
              strokeWidth="1"
            />
          ))}

          {/* Sliding kernel bracket */}
          <path d="M 520 117 L 520 123 L 572 123 L 572 117" fill="none" stroke="#24242e" strokeWidth="1.4" />
          <text x="546" y="142" textAnchor="middle" fontSize="11" fontWeight="700" fill="#8b1e3f">
            {isSensitive ? "1,230-d (PP: 252-d)" : "686-d (PP: 152-d)"}
          </text>
          <text x="546" y="160" textAnchor="middle" fontSize="10.5" fontWeight="500" fill="#24242e">
            1D convolutional kernel
          </text>

          {/* Connector 3 -> 4 */}
          <line x1="634" y1="114" x2="666" y2="114" stroke="#686876" strokeWidth="1.5" />
          <polygon points="666,110 673,114 666,118" fill="#686876" />

          {/* Stage 4: Tapered Feature Maps + Sigmoid Node */}
          <rect x="680" y="54" width="16" height="116" rx="5" fill="#fce7ef" stroke="#8b1e3f" strokeWidth="1.3" />
          <rect x="706" y="68" width="16" height="88" rx="5" fill="#fce7ef" stroke="#8b1e3f" strokeWidth="1.3" />
          <rect x="732" y="82" width="16" height="60" rx="5" fill="#e0f2fe" stroke="#1d6fa5" strokeWidth="1.3" />

          <line x1="748" y1="90" x2="784" y2="112" stroke="#686876" strokeWidth="1.2" />
          <line x1="748" y1="112" x2="784" y2="112" stroke="#686876" strokeWidth="1.2" />
          <line x1="748" y1="134" x2="784" y2="112" stroke="#686876" strokeWidth="1.2" />
          <circle cx="800" cy="112" r="16" fill="#ffffff" stroke="#8b1e3f" strokeWidth="1.7" />
          <text
            x="800"
            y="116"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill="#8b1e3f"
          >
            σ(z)
          </text>
          <text x="750" y="190" textAnchor="middle" fontSize="10.5" fontWeight="500" fill="#24242e">
            Conv1D → MaxPool → Dense (P ≥ 0.50)
          </text>

          {/* Connector 4 -> 5 */}
          <line x1="822" y1="112" x2="854" y2="112" stroke="#686876" strokeWidth="1.5" />
          <polygon points="854,108 861,112 854,116" fill="#686876" />

          {/* Stage 5: Mini Bipartite Network + Annotation Summary */}
          <g transform="translate(868, 54)">
            <line x1="14" y1="18" x2="58" y2="18" stroke="#8b1e3f" strokeWidth="1.6" />
            <line x1="14" y1="18" x2="58" y2="48" stroke="#686876" strokeWidth="1.3" />
            <line x1="14" y1="48" x2="58" y2="48" stroke="#8b1e3f" strokeWidth="1.6" />
            <line x1="14" y1="78" x2="58" y2="48" stroke="#686876" strokeWidth="1.3" />
            <line x1="14" y1="78" x2="58" y2="78" stroke="#8b1e3f" strokeWidth="1.6" />
            {[18, 48, 78].map((ny) => (
              <g key={ny}>
                <circle cx="14" cy={ny} r="5.5" fill="#8b1e3f" />
                <circle cx="58" cy={ny} r="5.5" fill="#1d6fa5" />
              </g>
            ))}
            <text x="72" y="23" fontSize="11.5" fontWeight="600" fill="#141418">
              Ranked TSV / CSV
            </text>
            <text x="72" y="53" fontSize="11.5" fontWeight="600" fill="#141418">
              SwissProt &amp; GO
            </text>
            <text x="72" y="83" fontSize="11.5" fontWeight="600" fill="#141418">
              Cytoscape Graph
            </text>
          </g>
        </svg>
      </div>
    </figure>
  );
}
