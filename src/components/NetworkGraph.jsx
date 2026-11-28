import { useEffect, useMemo, useRef, useState } from "react";
import cytoscape from "cytoscape";

const HOST_COLOR = "#1d6fa5";
const PATHOGEN_COLOR = "#8b1e3f";
const EDGE_HIGHLIGHT = "#141418";

function buildVisibleNetwork(nodes, edges) {
  const hostNodes = nodes.filter((node) => node.type === "host").sort((a, b) => b.degree - a.degree);
  const pathogenNodes = nodes.filter((node) => node.type === "pathogen").sort((a, b) => b.degree - a.degree);

  const maxPerSide = 80;
  const visibleHosts = hostNodes.slice(0, maxPerSide);
  const visiblePathogens = pathogenNodes.slice(0, maxPerSide);
  const visibleIds = new Set([...visibleHosts, ...visiblePathogens].map((node) => node.id));
  const visibleEdges = edges.filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target));

  return {
    hosts: visibleHosts,
    pathogens: visiblePathogens,
    edges: visibleEdges,
    clipped: visibleHosts.length < hostNodes.length || visiblePathogens.length < pathogenNodes.length,
  };
}

function downloadBlob(filename, mimeType, content) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function NetworkGraph({ nodes, edges, interactions = [] }) {
  const network = useMemo(() => buildVisibleNetwork(nodes, edges), [nodes, edges]);
  const [selectedId, setSelectedId] = useState(
    () => network.hosts[0]?.id || network.pathogens[0]?.id || null,
  );
  const [showInteractions, setShowInteractions] = useState(false);
  const [layoutMode, setLayoutMode] = useState("cose");
  const graphRef = useRef(null);
  const cyRef = useRef(null);
  const layoutRef = useRef(null);

  useEffect(() => {
    const fallbackId = network.hosts[0]?.id || network.pathogens[0]?.id || null;
    if (!selectedId || ![...network.hosts, ...network.pathogens].some((node) => node.id === selectedId)) {
      setSelectedId(fallbackId);
    }
  }, [network, selectedId]);

  const visibleNodes = useMemo(() => [...network.hosts, ...network.pathogens], [network]);
  const nodeIndex = useMemo(() => new Map(visibleNodes.map((node) => [node.id, node])), [visibleNodes]);

  const connectedEdges = useMemo(
    () =>
      selectedId
        ? network.edges.filter((edge) => edge.source === selectedId || edge.target === selectedId)
        : [],
    [network.edges, selectedId],
  );

  const connectedNodes = useMemo(() => {
    if (!selectedId) return [];
    return connectedEdges
      .map((edge) => nodeIndex.get(edge.source === selectedId ? edge.target : edge.source))
      .filter(Boolean)
      .sort((a, b) => b.degree - a.degree);
  }, [connectedEdges, nodeIndex, selectedId]);

  const selectedNode = selectedId ? nodeIndex.get(selectedId) || null : null;

  const filteredInteractions = useMemo(() => {
    if (!selectedId) return interactions;
    return interactions.filter(
      (interaction) =>
        interaction.hostProtein === selectedId || interaction.pathogenProtein === selectedId,
    );
  }, [interactions, selectedId]);

  useEffect(() => {
    if (!graphRef.current) return undefined;

    const elements = [
      ...visibleNodes.map((node) => ({
        data: {
          id: node.id,
          label: node.label,
          type: node.type,
          degree: node.degree || 0,
          hit: node.hit || "",
          hitAccession: node.hitAccession || "",
          description: node.description || "",
          organism: node.organism || "",
          go: "",
        },
      })),
      ...network.edges.map((edge) => ({
        data: {
          id: edge.id,
          source: edge.source,
          target: edge.target,
        },
      })),
    ];

    const cy = cytoscape({
      container: graphRef.current,
      elements,
      style: [
        {
          selector: "node",
          style: {
            label: "data(label)",
            "background-color": (el) => (el.data("type") === "host" ? HOST_COLOR : PATHOGEN_COLOR),
            color: "#141418",
            "font-family":
              "-apple-system, BlinkMacSystemFont, Segoe UI, system-ui, Helvetica Neue, Arial, sans-serif",
            "font-size": 11,
            "font-weight": 600,
            "text-wrap": "none",
            "text-valign": "top",
            "text-halign": "center",
            "text-margin-y": -6,
            "text-outline-width": 3,
            "text-outline-color": "#ffffff",
            width: (el) => Math.min(20, Math.max(9, 7 + Math.sqrt(el.data("degree") || 1) * 1.3)),
            height: (el) => Math.min(20, Math.max(9, 7 + Math.sqrt(el.data("degree") || 1) * 1.3)),
            "border-width": 0,
          },
        },
        {
          selector: "edge",
          style: {
            width: 1.5,
            "line-color": "#b4b4c0",
            "curve-style": "bezier",
            opacity: 0.88,
          },
        },
        {
          selector: "node:selected",
          style: {
            "border-width": 3,
            "border-color": EDGE_HIGHLIGHT,
          },
        },
        {
          selector: "edge:selected",
          style: {
            width: 2.6,
            "line-color": HOST_COLOR,
            opacity: 1,
          },
        },
      ],
      wheelSensitivity: 0.18,
      minZoom: 0.25,
      maxZoom: 2.4,
    });

    cy.on("tap", "node", (event) => {
      setSelectedId(event.target.id());
      setShowInteractions(true);
    });

    cyRef.current = cy;

    let resizeFrame = null;
    const resizeGraph = () => {
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        if (cyRef.current !== cy || cy.destroyed()) return;
        cy.resize();
        cy.fit(cy.elements(), 48);
      });
    };
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resizeGraph);
    resizeObserver?.observe(graphRef.current);
    window.addEventListener("resize", resizeGraph);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resizeGraph);
      if (resizeFrame !== null) cancelAnimationFrame(resizeFrame);
      if (layoutRef.current) {
        layoutRef.current.stop();
        layoutRef.current = null;
      }
      cy.stop(true, true);
      if (cyRef.current === cy) cyRef.current = null;
      cy.destroy();
    };
  }, [network.edges, visibleNodes]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return undefined;

    const layoutByMode = {
      cose: {
        name: "cose",
        animate: false,
        fit: true,
        padding: 56,
        idealEdgeLength: 120,
        nodeRepulsion: 14000,
        gravity: 0.24,
        numIter: 1200,
      },
      concentric: {
        name: "concentric",
        animate: false,
        fit: true,
        padding: 56,
        minNodeSpacing: 18,
        concentric: (node) =>
          node.data("type") === "pathogen" ? 3 : Math.max(1, node.data("degree") || 1),
        levelWidth: () => 1,
      },
      circle: { name: "circle", animate: false, fit: true, padding: 56 },
      breadthfirst: {
        name: "breadthfirst",
        animate: false,
        fit: true,
        padding: 56,
        directed: false,
        spacingFactor: 1.15,
      },
      grid: { name: "grid", animate: false, fit: true, padding: 56, avoidOverlap: true },
    };

    const layoutOptions = layoutByMode[layoutMode] || layoutByMode.cose;
    layoutRef.current?.stop();
    const layout = cy.layout(layoutOptions);
    layoutRef.current = layout;
    layout.run();

    return () => {
      if (!cy.destroyed()) layout.stop();
      if (layoutRef.current === layout) layoutRef.current = null;
    };
  }, [layoutMode, network]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.elements().unselect();
    if (!selectedId) return;
    const selected = cy.getElementById(selectedId);
    if (selected && !selected.empty()) selected.select();
  }, [selectedId]);

  const exportImage = () => {
    const cy = cyRef.current;
    if (!cy || cy.destroyed()) return;
    const pngData = cy.png({ full: true, scale: 2, bg: "#ffffff" });
    const link = document.createElement("a");
    link.href = pngData;
    link.download = "DeepHPI-network.png";
    link.click();
  };

  const exportJson = () => {
    downloadBlob(
      "DeepHPI-network.json",
      "application/json;charset=utf-8",
      JSON.stringify({ nodes, edges, interactions }, null, 2),
    );
  };

  if (!nodes.length) {
    return (
      <div className="rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-6 text-sm font-medium text-[var(--muted)]">
        No positive interaction edges were returned to render in the graph.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Rounded Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] px-4 py-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-[var(--ink)]">Layout:</span>
          {[
            ["cose", "Force (CoSE)"],
            ["concentric", "Concentric"],
            ["circle", "Circular"],
            ["breadthfirst", "Hierarchy"],
            ["grid", "Grid"],
          ].map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setLayoutMode(val)}
              aria-pressed={layoutMode === val}
              className={`rounded-lg border-2 px-3 py-1.5 text-sm font-semibold transition ${
                layoutMode === val
                  ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                  : "border-[var(--line-strong)] bg-white text-[var(--ink)] hover:border-[var(--brand)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--body)]">
            <span className="h-3 w-3 rounded-full bg-[var(--host)]" />
            Host ({network.hosts.length})
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--body)]">
            <span className="h-3 w-3 rounded-full bg-[var(--pathogen)]" />
            Pathogen ({network.pathogens.length})
          </span>
          <span className="font-mono font-semibold text-[var(--muted)]">
            {network.edges.length} edges
          </span>
          {network.clipped ? (
            <span className="text-[var(--muted)]">(top 80/side)</span>
          ) : null}
          <button
            type="button"
            onClick={exportImage}
            className="btn-outline !min-h-0 !bg-white !px-3 !py-1.5 !text-sm"
          >
            Export PNG
          </button>
          <button
            type="button"
            onClick={exportJson}
            className="btn-outline !min-h-0 !bg-white !px-3 !py-1.5 !text-sm"
          >
            JSON
          </button>
        </div>
      </div>

      {/* Rounded Cytoscape Frame + Rounded Inspector Card */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div
          ref={graphRef}
          className="h-[520px] w-full rounded-2xl border border-[var(--line-strong)] bg-[#fcfdfe] sm:h-[600px]"
        />

        <aside className="rounded-2xl border border-[var(--line-strong)] bg-[var(--subtle)] p-5">
          {selectedNode ? (
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-semibold text-[var(--muted)]">Selected protein</p>
                <p className="mt-0.5 break-all font-mono text-base font-bold text-[var(--ink)]">
                  {selectedNode.label}
                </p>
                <p className="mt-1 font-mono text-sm text-[var(--muted)]">
                  <span
                    className={`font-bold capitalize ${
                      selectedNode.type === "host" ? "text-[var(--host)]" : "text-[var(--pathogen)]"
                    }`}
                  >
                    {selectedNode.type}
                  </span>{" "}
                  · degree {selectedNode.degree}
                </p>
              </div>

              <div className="border-t border-[var(--line)] pt-3.5">
                <p className="font-bold text-[var(--ink)]">DIAMOND SwissProt homolog</p>
                {selectedNode.hit && selectedNode.hit !== "no hit" ? (
                  <div className="mt-1.5 space-y-1">
                    <a
                      href={`https://www.uniprot.org/uniprotkb/${encodeURIComponent(
                        selectedNode.hitAccession || selectedNode.hit,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono font-bold text-[var(--host)] underline underline-offset-2"
                    >
                      {selectedNode.hit} ↗
                    </a>
                    {selectedNode.description ? (
                      <p className="text-[var(--body)]">{selectedNode.description}</p>
                    ) : null}
                    {selectedNode.organism ? (
                      <p className="italic text-[var(--muted)]">{selectedNode.organism}</p>
                    ) : null}
                  </div>
                ) : (
                  <p className="mt-1 text-[var(--muted)]">No SwissProt reference hit.</p>
                )}
              </div>

              <div className="border-t border-[var(--line)] pt-3.5">
                <p className="font-bold text-[var(--ink)]">
                  Connected partners ({connectedNodes.length})
                </p>
                <ul className="mt-2 space-y-1.5">
                  {connectedNodes.slice(0, 12).map((node) => (
                    <li key={node.id} className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(node.id);
                          setShowInteractions(true);
                        }}
                        className="truncate font-mono text-sm font-semibold text-[var(--host)] hover:underline"
                      >
                        {node.label}
                      </button>
                      <span className="shrink-0 font-mono text-sm text-[var(--muted)]">
                        deg {node.degree}
                      </span>
                    </li>
                  ))}
                  {!connectedNodes.length ? (
                    <li className="text-[var(--muted)]">None in current view.</li>
                  ) : null}
                </ul>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--muted)]">
              Click any node in the graph to inspect its interactions.
            </p>
          )}
        </aside>
      </div>

      {/* Collapsible Edge Table */}
      <section className="space-y-3 border-t border-[var(--line)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="network-edge-heading" className="text-base font-bold text-[var(--ink)]">
            {selectedNode
              ? `Edges incident to ${selectedNode.label} (${filteredInteractions.length})`
              : `All network edges (${filteredInteractions.length})`}
          </h3>
          <button
            type="button"
            aria-expanded={showInteractions}
            aria-controls="network-edge-region"
            onClick={() => setShowInteractions((cur) => !cur)}
            className="btn-outline !min-h-0 !px-3.5 !py-1.5 !text-sm"
          >
            {showInteractions ? "Hide edge table" : "Show edge table"}
          </button>
        </div>

        {showInteractions ? (
          <div
            id="network-edge-region"
            tabIndex={0}
            role="region"
            aria-labelledby="network-edge-heading"
            className="hpi-table-region !max-h-80"
          >
            <table className="hpi-table text-left text-sm">
              <thead>
                <tr className="text-sm font-semibold text-[var(--ink)]">
                  <th className="px-4 py-3">Host Protein</th>
                  <th className="px-4 py-3">Host SwissProt</th>
                  <th className="px-4 py-3">Pathogen Protein</th>
                  <th className="px-4 py-3">Pathogen SwissProt</th>
                  <th className="px-4 py-3">Probability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {filteredInteractions.map((interaction) => (
                  <tr key={interaction.id}>
                    <th scope="row" className="px-4 py-2.5 font-mono font-semibold text-[var(--host)]">
                      {interaction.hostProtein}
                    </th>
                    <td className="px-4 py-2.5 font-mono text-[var(--muted)]">
                      {interaction.hostHit || "—"}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-[var(--pathogen)]">
                      {interaction.pathogenProtein}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[var(--muted)]">
                      {interaction.pathogenHit || "—"}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-[var(--ink)]">
                      {interaction.confidence ? Number(interaction.confidence).toFixed(4) : "Curated"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}
