// MapCanvas.jsx — SVG interactive graph visualization

import { useRef, useState, useCallback, useEffect, useMemo } from 'react';

const NODE_COLORS = {
  source:      '#10b981',
  destination: '#ef4444',
  path:        '#3b82f6',
  alt1:        '#f59e0b',
  alt2:        '#8b5cf6',
  default:     '#334155',
  closed:      '#7f1d1d',
};

const EDGE_CLASSES = {
  path: 'flow',
  alt1: 'alt1',
  alt2: 'alt2',
  closed: 'closed',
  default: '',
};

function getNodeColor(nodeId, route, alternatives, source, destination) {
  if (nodeId === source)      return NODE_COLORS.source;
  if (nodeId === destination) return NODE_COLORS.destination;
  if (route?.path?.includes(nodeId)) return NODE_COLORS.path;
  if (alternatives[0]?.path?.includes(nodeId)) return NODE_COLORS.alt1;
  if (alternatives[1]?.path?.includes(nodeId)) return NODE_COLORS.alt2;
  return NODE_COLORS.default;
}

function getEdgeClass(u, v, route, alternatives, closedEdges) {
  const isClosedEdge = closedEdges.some(
    ([a, b]) => (a === u && b === v) || (a === v && b === u)
  );
  if (isClosedEdge) return 'closed';

  const pathEdge = (path) => {
    if (!path) return false;
    for (let i = 0; i < path.length - 1; i++) {
      if ((path[i] === u && path[i+1] === v) || (path[i] === v && path[i+1] === u))
        return true;
    }
    return false;
  };

  if (route?.path && pathEdge(route.path)) return 'path';
  if (alternatives[0]?.path && pathEdge(alternatives[0].path)) return 'alt1';
  if (alternatives[1]?.path && pathEdge(alternatives[1].path)) return 'alt2';
  return 'default';
}

export default function MapCanvas({
  graphData,
  route,
  alternatives,
  source,
  destination,
  onNodeClick,
  selectMode,    // 'source' | 'destination' | null
  closureMode,
  onEdgeClick,
}) {
  const svgRef = useRef(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const [dragging, setDragging]   = useState(false);
  const [dragStart, setDragStart] = useState(null);
  const [hoveredNode, setHoveredNode] = useState(null);
  const [hoveredEdge, setHoveredEdge] = useState(null);

  // Collect closed edges from graphData
  const closedEdges = useMemo(() =>
    (graphData.edges || [])
      .filter(e => e.closed)
      .map(e => [e.source, e.target]),
    [graphData.edges]
  );

  // Auto-fit graph when nodes change
  useEffect(() => {
    const nodes = graphData.nodes || [];
    if (!nodes.length || !svgRef.current) return;

    const rect = svgRef.current.getBoundingClientRect();
    const xs = nodes.map(n => n.x);
    const ys = nodes.map(n => n.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const gw = maxX - minX || 1, gh = maxY - minY || 1;

    const pad = 80;
    const scale = Math.min(
      (rect.width  - pad * 2) / gw,
      (rect.height - pad * 2) / gh,
      1.4
    );
    const x = (rect.width  - gw * scale) / 2 - minX * scale;
    const y = (rect.height - gh * scale) / 2 - minY * scale;
    setTransform({ x, y, scale });
  }, [graphData.nodes?.length]);

  // ── Pan & Zoom ──────────────────────────────────────────────────────────
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    setDragging(true);
    setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  };

  const handleMouseMove = (e) => {
    if (!dragging) return;
    setTransform(t => ({ ...t, x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }));
  };

  const handleMouseUp = () => setDragging(false);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const delta  = e.deltaY < 0 ? 1.12 : 0.88;
    const rect   = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    setTransform(t => {
      const ns = Math.min(Math.max(t.scale * delta, 0.25), 4);
      return {
        scale: ns,
        x: mx - (mx - t.x) * (ns / t.scale),
        y: my - (my - t.y) * (ns / t.scale),
      };
    });
  }, []);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const nodes = graphData.nodes || [];
  const edges = graphData.edges || [];
  const nodeMap = useMemo(() => {
    const m = {};
    nodes.forEach(n => { m[n.id] = n; });
    return m;
  }, [nodes]);

  const cursorStyle = selectMode
    ? (selectMode === 'source' ? 'crosshair' : 'crosshair')
    : closureMode ? 'not-allowed' : dragging ? 'grabbing' : 'grab';

  return (
    <div
      className="map-container"
      style={{ cursor: cursorStyle }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Hint chip */}
      {selectMode && (
        <div className="status-chip" style={{
          borderColor: selectMode === 'source' ? 'rgba(16,185,129,0.5)' : 'rgba(239,68,68,0.5)',
          color: selectMode === 'source' ? '#34d399' : '#f87171',
        }}>
          {selectMode === 'source' ? '🟢 Click a node to set SOURCE' : '🔴 Click a node to set DESTINATION'}
        </div>
      )}
      {closureMode && (
        <div className="status-chip" style={{ borderColor: 'rgba(245,158,11,0.5)', color: '#fbbf24' }}>
          ⚠️ Click an edge to toggle road closure
        </div>
      )}

      <svg
        ref={svgRef}
        className="map-svg"
        onMouseDown={handleMouseDown}
      >
        <defs>
          <filter id="glow-blue">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="glow-green">
            <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <filter id="glow-red">
            <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
            <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
            markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(59,130,246,0.6)" />
          </marker>
        </defs>

        <g transform={`translate(${transform.x},${transform.y}) scale(${transform.scale})`}>
          {/* Edges */}
          {edges.map((edge, i) => {
            const u = nodeMap[edge.source];
            const v = nodeMap[edge.target];
            if (!u || !v) return null;
            const eClass = getEdgeClass(edge.source, edge.target, route, alternatives, closedEdges);
            const mx = (u.x + v.x) / 2;
            const my = (u.y + v.y) / 2;
            const isHovered = hoveredEdge === i;

            return (
              <g key={i}>
                {/* Clickable hit area */}
                <line
                  x1={u.x} y1={u.y} x2={v.x} y2={v.y}
                  stroke="transparent"
                  strokeWidth={12}
                  style={{ cursor: closureMode ? 'pointer' : 'default' }}
                  onMouseEnter={() => setHoveredEdge(i)}
                  onMouseLeave={() => setHoveredEdge(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (closureMode) onEdgeClick?.(edge.source, edge.target, edge.closed);
                  }}
                />
                {/* Visual edge */}
                <line
                  x1={u.x} y1={u.y} x2={v.x} y2={v.y}
                  className={`edge-line ${EDGE_CLASSES[eClass] || ''}`}
                  strokeOpacity={isHovered ? 1 : undefined}
                  strokeWidth={isHovered && closureMode ? 3 : undefined}
                  pointerEvents="none"
                />
                {/* Weight label */}
                {transform.scale > 0.7 && (
                  <text
                    x={mx} y={my - 5}
                    textAnchor="middle"
                    fontSize={9 / transform.scale * 0.9}
                    fill={eClass === 'closed' ? '#f87171' : eClass === 'path' ? '#93c5fd' : 'rgba(148,163,184,0.5)'}
                    fontFamily="JetBrains Mono, monospace"
                    pointerEvents="none"
                  >
                    {edge.weight}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node, i) => {
            const color = getNodeColor(node.id, route, alternatives, source, destination);
            const isSource = node.id === source;
            const isDest   = node.id === destination;
            const isPath   = route?.path?.includes(node.id);
            const isHovered = hoveredNode === node.id;
            const filter = isSource ? 'url(#glow-green)' : isDest ? 'url(#glow-red)' : isPath ? 'url(#glow-blue)' : undefined;
            const r = isSource || isDest ? 13 : isPath ? 11 : isHovered ? 12 : 9;

            return (
              <g
                key={node.id}
                style={{ animationDelay: `${i * 8}ms` }}
                onClick={(e) => {
                  e.stopPropagation();
                  onNodeClick?.(node.id);
                }}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
              >
                {/* Outer ring for source/dest */}
                {(isSource || isDest) && (
                  <circle
                    cx={node.x} cy={node.y}
                    r={r + 6}
                    fill="none"
                    stroke={color}
                    strokeWidth={1.5}
                    strokeOpacity={0.4}
                    className="animate-pulse-glow"
                  />
                )}
                <circle
                  cx={node.x} cy={node.y}
                  r={r}
                  fill={color}
                  className="node-circle"
                  filter={filter}
                  stroke={isHovered ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.1)'}
                  strokeWidth={1.5}
                />
                {/* Label */}
                {transform.scale > 0.6 && (
                  <text
                    x={node.x}
                    y={node.y + r + 14}
                    textAnchor="middle"
                    className="node-label"
                    fontSize={10 / transform.scale * 0.9}
                    fontWeight={isSource || isDest || isPath ? '600' : '400'}
                    fill={isSource ? '#34d399' : isDest ? '#f87171' : isPath ? '#93c5fd' : 'rgba(148,163,184,0.6)'}
                  >
                    {node.label || node.id}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Zoom Controls */}
      <div style={{
        position: 'absolute', bottom: 20, right: 20,
        display: 'flex', flexDirection: 'column', gap: 4,
      }}>
        {[
          { label: '+', delta: 1.2 },
          { label: '−', delta: 0.83 },
          { label: '⊡', reset: true },
        ].map(({ label, delta, reset }) => (
          <button
            key={label}
            onClick={() => {
              if (reset) {
                const nodes = graphData.nodes || [];
                if (!nodes.length || !svgRef.current) return;
                const rect = svgRef.current.getBoundingClientRect();
                const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y);
                const minX = Math.min(...xs), maxX = Math.max(...xs);
                const minY = Math.min(...ys), maxY = Math.max(...ys);
                const gw = maxX - minX || 1, gh = maxY - minY || 1;
                const pad = 80;
                const scale = Math.min((rect.width - pad*2)/gw, (rect.height - pad*2)/gh, 1.4);
                setTransform({ x: (rect.width - gw*scale)/2 - minX*scale, y: (rect.height - gh*scale)/2 - minY*scale, scale });
              } else {
                setTransform(t => ({ ...t, scale: Math.min(Math.max(t.scale * delta, 0.25), 4) }));
              }
            }}
            style={{
              width: 36, height: 36,
              background: 'rgba(10,22,40,0.85)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 8,
              color: '#94a3b8',
              fontSize: label === '⊡' ? 16 : 20,
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Empty state */}
      {!nodes.length && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 12, pointerEvents: 'none',
        }}>
          <div style={{ fontSize: 48 }}>🗺️</div>
          <div style={{ color: '#475569', fontSize: 15, fontWeight: 500 }}>
            Load a graph preset to get started
          </div>
        </div>
      )}
    </div>
  );
}
