// App.jsx — Main application layout

import { useState, useEffect, useCallback } from 'react';
import MapCanvas         from './components/MapCanvas';
import ControlPanel      from './components/ControlPanel';
import StatsPanel        from './components/StatsPanel';
import AlternativeRoutes from './components/AlternativeRoutes';
import Legend            from './components/Legend';
import { useGraph }      from './hooks/useGraph';
import { AlertCircle, X, Wifi, WifiOff } from 'lucide-react';

export default function App() {
  const {
    graphData, route, alternatives, loading, error, stats, benchmark,
    fetchGraph, loadPreset, findRoute, findAlternatives,
    toggleClosure, resetClosures, runBenchmark,
    clearError, setRoute, setAlternatives, setStats,
  } = useGraph();

  const [source,           setSource]           = useState('');
  const [destination,      setDestination]      = useState('');
  const [algorithm,        setAlgorithm]        = useState('dijkstra');
  const [selectMode,       setSelectMode]       = useState(null);   // 'source' | 'destination' | null
  const [closureMode,      setClosureMode]      = useState(false);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [backendOnline,    setBackendOnline]    = useState(null);   // null = unknown

  // ── Check backend on mount ────────────────────────────────────────────
  useEffect(() => {
    fetch('http://localhost:8000/')
      .then(() => { setBackendOnline(true); })
      .catch(() => { setBackendOnline(false); });
  }, []);

  // ── Load default preset ───────────────────────────────────────────────
  useEffect(() => {
    if (backendOnline) {
      loadPreset('city');
    }
  }, [backendOnline]);

  // ── Node click handler ────────────────────────────────────────────────
  const handleNodeClick = useCallback((nodeId) => {
    if (selectMode === 'source') {
      setSource(nodeId);
      setSelectMode(null);
    } else if (selectMode === 'destination') {
      setDestination(nodeId);
      setSelectMode(null);
    }
    // else: clicking a node selects source first, then dest
    else if (!source) {
      setSource(nodeId);
    } else if (!destination) {
      setDestination(nodeId);
    }
  }, [selectMode, source, destination]);

  // ── Edge click (closure toggle) ───────────────────────────────────────
  const handleEdgeClick = useCallback((u, v, isClosed) => {
    toggleClosure(u, v, !isClosed);
  }, [toggleClosure]);

  // ── Find route ────────────────────────────────────────────────────────
  const handleFindRoute = useCallback((src, dst, algo) => {
    setRoute(null);
    setAlternatives([]);
    setStats(null);
    findRoute(src, dst, algo);
    if (showAlternatives) {
      findAlternatives(src, dst);
    }
  }, [findRoute, findAlternatives, showAlternatives]);

  // ── Reset source/dest when graph changes ──────────────────────────────
  const handleLoadPreset = useCallback((key) => {
    setSource('');
    setDestination('');
    setRoute(null);
    setAlternatives([]);
    setStats(null);
    loadPreset(key);
  }, [loadPreset]);

  // ── Alternatives toggle ───────────────────────────────────────────────
  const handleToggleAlternatives = () => {
    setShowAlternatives(v => !v);
    if (!showAlternatives && source && destination) {
      findAlternatives(source, destination);
    }
  };

  const rightPanelHasContent = stats || benchmark || (showAlternatives && alternatives.length > 0);

  return (
    <div style={{
      width: '100vw', height: '100vh',
      display: 'flex',
      background: 'var(--bg-primary)',
      overflow: 'hidden',
    }}>
      {/* ── Left Sidebar ── */}
      <ControlPanel
        loading={loading}
        source={source}
        destination={destination}
        onSetSource={setSource}
        onSetDest={setDestination}
        selectMode={selectMode}
        onSetSelectMode={setSelectMode}
        algorithm={algorithm}
        onAlgorithmChange={setAlgorithm}
        graphData={graphData}
        onLoadPreset={handleLoadPreset}
        onFindRoute={handleFindRoute}
        onFindAlternatives={findAlternatives}
        showAlternatives={showAlternatives}
        onToggleAlternatives={handleToggleAlternatives}
        closureMode={closureMode}
        onToggleClosure={() => setClosureMode(v => !v)}
        onResetClosures={resetClosures}
        onRunBenchmark={runBenchmark}
      />

      {/* ── Main Map Area ── */}
      <div style={{
        flex: 1, position: 'relative',
        borderLeft: '1px solid rgba(255,255,255,0.05)',
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }}>
        {/* Top bar */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          height: 48,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 16px',
          background: 'rgba(5,11,24,0.7)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          zIndex: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>
              {source && <span style={{ color: '#34d399' }}>{source}</span>}
              {source && destination && <span style={{ color: '#334155', margin: '0 8px' }}>→</span>}
              {destination && <span style={{ color: '#f87171' }}>{destination}</span>}
              {!source && !destination && <span>Click nodes to select route</span>}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {backendOnline === true && (
              <span className="badge badge-green"><span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} /> API Online</span>
            )}
            {backendOnline === false && (
              <span className="badge badge-red"><span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} /> API Offline</span>
            )}
            {loading && (
              <span className="badge badge-blue animate-pulse-glow">⟳ Computing...</span>
            )}
          </div>
        </div>

        {/* Backend offline warning */}
        {backendOnline === false && (
          <div style={{
            position: 'absolute', top: 60, left: '50%', transform: 'translateX(-50%)',
            background: 'rgba(127,29,29,0.9)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(239,68,68,0.4)',
            borderRadius: 12, padding: '12px 20px',
            display: 'flex', alignItems: 'center', gap: 10,
            zIndex: 20, maxWidth: 480,
          }}>
            <WifiOff size={16} color="#f87171" />
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#fca5a5' }}>Backend not running</div>
              <div style={{ fontSize: 12, color: '#f87171', marginTop: 2 }}>
                Start it with: <code style={{ fontFamily: 'JetBrains Mono', background: 'rgba(0,0,0,0.3)', padding: '1px 6px', borderRadius: 4 }}>
                  uvicorn main:app --reload
                </code>
              </div>
            </div>
          </div>
        )}

        {/* Map canvas */}
        <div style={{ position: 'absolute', inset: 0, top: 48 }}>
          <MapCanvas
            graphData={graphData}
            route={route}
            alternatives={showAlternatives ? alternatives : []}
            source={source}
            destination={destination}
            onNodeClick={handleNodeClick}
            selectMode={selectMode}
            closureMode={closureMode}
            onEdgeClick={handleEdgeClick}
          />
        </div>
      </div>

      {/* ── Right Sidebar ── */}
      <div className="sidebar" style={{ borderLeft: '1px solid rgba(255,255,255,0.05)' }}>
        {/* Error toast */}
        {error && (
          <div className="glass animate-fade-up" style={{
            padding: '12px 14px',
            background: 'rgba(127,29,29,0.4)',
            borderColor: 'rgba(239,68,68,0.3)',
            display: 'flex', alignItems: 'flex-start', gap: 8,
          }}>
            <AlertCircle size={14} color="#f87171" style={{ marginTop: 1, flexShrink: 0 }} />
            <div style={{ flex: 1, fontSize: 12, color: '#fca5a5', lineHeight: 1.5 }}>{error}</div>
            <button onClick={clearError} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b', padding: 0 }}>
              <X size={13} />
            </button>
          </div>
        )}

        {/* Stats */}
        <StatsPanel stats={stats} route={route} graphData={graphData} benchmark={benchmark} />

        {/* Alternatives */}
        <AlternativeRoutes alternatives={alternatives} visible={showAlternatives} graphData={graphData} />

        {/* Legend (always visible at bottom) */}
        <Legend />

        {/* Empty state */}
        {!rightPanelHasContent && !error && (
          <div className="glass" style={{
            padding: 20, textAlign: 'center',
            background: 'rgba(255,255,255,0.02)',
          }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🚀</div>
            <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.6 }}>
              Select source & destination, then click <strong style={{ color: '#60a5fa' }}>Find Route</strong> to see the algorithm in action
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
