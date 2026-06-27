// ControlPanel.jsx — Sidebar controls for algorithm selection, route finding, and presets

import { useState } from 'react';
import {
  Play, MapPin, Navigation, RotateCcw, Zap, Route,
  Network, Grid, AlertTriangle, Cpu, ChevronRight
} from 'lucide-react';

const PRESETS = [
  { key: 'city',    icon: '🏙️',  label: 'City Demo',       desc: '25 nodes · Urban' },
  { key: 'highway', icon: '🛣️',  label: 'Highway Net',     desc: '20 nodes · Express' },
  { key: 'grid',    icon: '⊞',   label: '4×4 Grid',        desc: '16 nodes · Uniform' },
];

const ALGORITHMS = [
  { key: 'dijkstra', label: 'Dijkstra',  color: '#3b82f6', badge: 'O((V+E)logV)', desc: 'Guaranteed shortest path' },
  { key: 'astar',    label: 'A* Search', color: '#10b981', badge: 'Heuristic',    desc: 'Faster with coordinates' },
  { key: 'bfs',      label: 'BFS',       color: '#8b5cf6', badge: 'O(V+E)',       desc: 'Unweighted shortest' },
];

export default function ControlPanel({
  loading,
  source, destination,
  onSetSource, onSetDest,
  selectMode, onSetSelectMode,
  algorithm, onAlgorithmChange,
  graphData,
  onLoadPreset,
  onFindRoute,
  onFindAlternatives,
  showAlternatives, onToggleAlternatives,
  closureMode, onToggleClosure,
  onResetClosures,
  onRunBenchmark,
}) {
  const [activePreset, setActivePreset] = useState('city');

  const nodeOptions = (graphData?.nodes || []).map(n => ({
    value: n.id,
    label: n.label ? `${n.id} — ${n.label}` : n.id,
  }));

  const handlePreset = (key) => {
    setActivePreset(key);
    onLoadPreset(key);
  };

  const canRoute = source && destination && source !== destination && graphData?.nodes?.length > 0;

  return (
    <aside className="sidebar">
      {/* ── Header ── */}
      <div className="glass" style={{ padding: '16px 18px', background: 'rgba(59,130,246,0.08)', borderColor: 'rgba(59,130,246,0.2)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, boxShadow: '0 0 16px rgba(59,130,246,0.4)',
          }}>🗺️</div>
          <div>
            <div className="font-display" style={{ fontWeight: 700, fontSize: 15, color: '#f0f6ff' }}>Route Optimiser</div>
            <div style={{ fontSize: 11, color: '#60a5fa' }}>Dijkstra · A* · BFS · Union-Find</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
          <span className="badge badge-blue">
            {(graphData?.nodes || []).length} nodes
          </span>
          <span className="badge badge-purple">
            {(graphData?.edges || []).length} edges
          </span>
          {(graphData?.edges || []).filter(e => e.closed).length > 0 && (
            <span className="badge badge-red">
              {(graphData?.edges || []).filter(e => e.closed).length} closed
            </span>
          )}
        </div>
      </div>

      {/* ── Presets ── */}
      <div className="glass" style={{ padding: 14 }}>
        <div className="section-title">Graph Preset</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {PRESETS.map(p => (
            <button
              key={p.key}
              onClick={() => handlePreset(p.key)}
              disabled={loading}
              className="btn"
              style={{
                justifyContent: 'flex-start',
                padding: '10px 14px',
                background: activePreset === p.key
                  ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${activePreset === p.key ? 'rgba(59,130,246,0.4)' : 'rgba(255,255,255,0.07)'}`,
                borderRadius: 10,
                color: activePreset === p.key ? '#93c5fd' : '#94a3b8',
                transition: 'all 0.2s',
              }}
            >
              <span style={{ fontSize: 18, lineHeight: 1 }}>{p.icon}</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: activePreset === p.key ? '#bfdbfe' : '#e2e8f0' }}>{p.label}</div>
                <div style={{ fontSize: 11, color: '#475569' }}>{p.desc}</div>
              </div>
              {activePreset === p.key && <ChevronRight size={14} style={{ marginLeft: 'auto', color: '#60a5fa' }} />}
            </button>
          ))}
        </div>
      </div>

      {/* ── Algorithm ── */}
      <div className="glass" style={{ padding: 14 }}>
        <div className="section-title">Algorithm</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {ALGORITHMS.map(a => (
            <button
              key={a.key}
              onClick={() => onAlgorithmChange(a.key)}
              className="btn"
              style={{
                justifyContent: 'flex-start',
                padding: '10px 14px',
                background: algorithm === a.key
                  ? `${a.color}18` : 'rgba(255,255,255,0.03)',
                border: `1px solid ${algorithm === a.key ? `${a.color}50` : 'rgba(255,255,255,0.07)'}`,
                borderRadius: 10,
                color: algorithm === a.key ? a.color : '#94a3b8',
                transition: 'all 0.2s',
                gap: 10,
              }}
            >
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: algorithm === a.key ? a.color : '#334155',
                boxShadow: algorithm === a.key ? `0 0 8px ${a.color}` : 'none',
                flexShrink: 0,
              }} />
              <div style={{ textAlign: 'left', flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: algorithm === a.key ? '#f0f6ff' : '#cbd5e1' }}>
                  {a.label}
                </div>
                <div style={{ fontSize: 10, color: '#475569' }}>{a.desc}</div>
              </div>
              <span style={{
                fontSize: 10, fontFamily: 'JetBrains Mono, monospace',
                color: algorithm === a.key ? a.color : '#334155',
                background: algorithm === a.key ? `${a.color}18` : 'rgba(255,255,255,0.04)',
                border: `1px solid ${algorithm === a.key ? `${a.color}30` : 'rgba(255,255,255,0.06)'}`,
                borderRadius: 6, padding: '2px 6px',
              }}>
                {a.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Source / Destination ── */}
      <div className="glass" style={{ padding: 14 }}>
        <div className="section-title">Route Selection</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

          {/* Source */}
          <div>
            <div style={{ fontSize: 11, color: '#475569', fontWeight: 600, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981', display: 'inline-block', boxShadow: '0 0 8px #10b981' }} />
              SOURCE NODE
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <select
                value={source || ''}
                onChange={e => onSetSource(e.target.value)}
                style={{ flex: 1 }}
              >
                <option value="">Select source...</option>
                {nodeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <button
                className="btn btn-ghost"
                style={{ padding: '10px 12px', background: selectMode === 'source' ? 'rgba(16,185,129,0.2)' : undefined, borderColor: selectMode === 'source' ? 'rgba(16,185,129,0.5)' : undefined }}
                title="Click a node on the map"
                onClick={() => onSetSelectMode(selectMode === 'source' ? null : 'source')}
              >
                <MapPin size={14} color={selectMode === 'source' ? '#10b981' : undefined} />
              </button>
            </div>
          </div>

          {/* Destination */}
          <div>
            <div style={{ fontSize: 11, color: '#475569', fontWeight: 600, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block', boxShadow: '0 0 8px #ef4444' }} />
              DESTINATION NODE
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <select
                value={destination || ''}
                onChange={e => onSetDest(e.target.value)}
                style={{ flex: 1 }}
              >
                <option value="">Select destination...</option>
                {nodeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <button
                className="btn btn-ghost"
                style={{ padding: '10px 12px', background: selectMode === 'destination' ? 'rgba(239,68,68,0.2)' : undefined, borderColor: selectMode === 'destination' ? 'rgba(239,68,68,0.5)' : undefined }}
                title="Click a node on the map"
                onClick={() => onSetSelectMode(selectMode === 'destination' ? null : 'destination')}
              >
                <Navigation size={14} color={selectMode === 'destination' ? '#ef4444' : undefined} />
              </button>
            </div>
          </div>
        </div>

        {/* Find Route Button */}
        <div style={{ marginTop: 12, display: 'flex', gap: 6 }}>
          <button
            className="btn btn-primary"
            style={{ flex: 1, justifyContent: 'center' }}
            disabled={!canRoute || loading}
            onClick={() => onFindRoute(source, destination, algorithm)}
          >
            {loading
              ? <><span className="animate-spin-slow" style={{ fontSize: 14 }}>⟳</span> Computing...</>
              : <><Play size={14} /> Find Route</>
            }
          </button>
          <button
            className="btn btn-ghost"
            style={{ padding: '10px 12px' }}
            disabled={!canRoute || loading}
            onClick={() => onFindAlternatives(source, destination)}
            title="Find alternative routes"
          >
            <Route size={14} />
          </button>
        </div>
      </div>

      {/* ── Road Controls ── */}
      <div className="glass" style={{ padding: 14 }}>
        <div className="section-title">Road Controls</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>

          <div
            className="toggle-wrap"
            onClick={() => onToggleClosure()}
            style={{ padding: '8px 0' }}
          >
            <div className={`toggle ${closureMode ? 'on' : ''}`} style={{
              background: closureMode ? '#f59e0b' : undefined,
              borderColor: closureMode ? '#f59e0b' : undefined,
              boxShadow: closureMode ? '0 0 12px rgba(245,158,11,0.4)' : undefined,
            }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: closureMode ? '#fbbf24' : '#cbd5e1' }}>
                <AlertTriangle size={12} style={{ display: 'inline', marginRight: 6 }} />
                Road Closure Mode
              </div>
              <div style={{ fontSize: 11, color: '#475569' }}>Click an edge to close/reopen</div>
            </div>
          </div>

          <div className="toggle-wrap" onClick={() => onToggleAlternatives()} style={{ padding: '8px 0' }}>
            <div className={`toggle ${showAlternatives ? 'on' : ''}`} style={{
              background: showAlternatives ? '#8b5cf6' : undefined,
              borderColor: showAlternatives ? '#8b5cf6' : undefined,
              boxShadow: showAlternatives ? '0 0 12px rgba(139,92,246,0.4)' : undefined,
            }} />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: showAlternatives ? '#a78bfa' : '#cbd5e1' }}>
                Alternative Routes
              </div>
              <div style={{ fontSize: 11, color: '#475569' }}>Show top-3 Yen's k-paths</div>
            </div>
          </div>

          <button className="btn btn-ghost" style={{ justifyContent: 'center' }} onClick={onResetClosures}>
            <RotateCcw size={13} /> Reset All Closures
          </button>
        </div>
      </div>

      {/* ── Benchmark ── */}
      <div className="glass" style={{ padding: 14, background: 'rgba(139,92,246,0.05)', borderColor: 'rgba(139,92,246,0.15)' }}>
        <div className="section-title">50k Node Benchmark</div>
        <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>
          Run algorithm on a 50,000-node sparse graph server-side
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['dijkstra', 'astar'].map(algo => (
            <button
              key={algo}
              className="btn btn-ghost"
              style={{ flex: 1, justifyContent: 'center', fontSize: 12 }}
              disabled={loading}
              onClick={() => onRunBenchmark(algo)}
            >
              <Cpu size={12} />
              {algo === 'dijkstra' ? 'Dijkstra' : 'A*'}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
