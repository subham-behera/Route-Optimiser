// StatsPanel.jsx — Algorithm result metrics and path display

import { Clock, Hash, TrendingUp, GitBranch, Zap, BarChart2 } from 'lucide-react';

const ALG_COLORS = {
  dijkstra: { color: '#3b82f6', bg: 'rgba(59,130,246,0.1)', border: 'rgba(59,130,246,0.25)', label: 'Dijkstra' },
  astar:    { color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.25)', label: 'A* Search' },
  bfs:      { color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)', border: 'rgba(139,92,246,0.25)', label: 'BFS' },
};

function MetricCard({ icon: Icon, label, value, color, unit = '' }) {
  return (
    <div className="metric-card" style={{ borderColor: `${color}25` }}>
      <div className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <Icon size={11} color={color} />
        {label}
      </div>
      <div className="metric-value" style={{ color }}>
        {value}
        {unit && <span style={{ fontSize: 13, fontWeight: 400, color: '#475569', marginLeft: 3 }}>{unit}</span>}
      </div>
    </div>
  );
}

export default function StatsPanel({ stats, route, graphData, benchmark }) {
  if (!stats && !benchmark) return null;

  const algInfo = ALG_COLORS[stats?.algorithm] || ALG_COLORS.dijkstra;
  const nodeMap = {};
  (graphData?.nodes || []).forEach(n => { nodeMap[n.id] = n; });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

      {/* ── Route Result ── */}
      {stats && (
        <div className="glass animate-slide-right" style={{ padding: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div className="section-title" style={{ margin: 0 }}>Route Result</div>
            <span className="badge" style={{ background: algInfo.bg, color: algInfo.color, borderColor: algInfo.border }}>
              {algInfo.label}
            </span>
          </div>

          {/* Metrics grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
            <MetricCard
              icon={TrendingUp}
              label="Total Distance"
              value={stats.total_weight}
              color={algInfo.color}
              unit="km"
            />
            <MetricCard
              icon={Clock}
              label="Compute Time"
              value={stats.time_ms < 1 ? stats.time_ms.toFixed(3) : stats.time_ms.toFixed(2)}
              color="#06b6d4"
              unit="ms"
            />
            <MetricCard
              icon={Hash}
              label="Nodes Explored"
              value={stats.nodes_explored}
              color="#f59e0b"
            />
            <MetricCard
              icon={GitBranch}
              label="Path Length"
              value={stats.path_length}
              color="#a78bfa"
              unit="nodes"
            />
          </div>

          {/* Complexity badge */}
          {stats.complexity && (
            <div style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
              borderRadius: 8, padding: '8px 12px',
              display: 'flex', alignItems: 'center', gap: 8,
              marginBottom: 10,
            }}>
              <Zap size={12} color="#f59e0b" />
              <span style={{ fontSize: 11, color: '#64748b' }}>Complexity:</span>
              <span className="font-mono" style={{ fontSize: 12, color: '#fbbf24' }}>{stats.complexity}</span>
            </div>
          )}

          {/* Path trace */}
          {route?.path && route.path.length > 0 && (
            <div>
              <div style={{ fontSize: 11, color: '#475569', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Path Trace
              </div>
              <div style={{
                display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center',
                maxHeight: 120, overflowY: 'auto',
              }}>
                {route.path.map((nodeId, i) => (
                  <span key={nodeId} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{
                      padding: '3px 8px',
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      fontFamily: 'JetBrains Mono, monospace',
                      background: i === 0
                        ? 'rgba(16,185,129,0.2)'
                        : i === route.path.length - 1
                          ? 'rgba(239,68,68,0.2)'
                          : 'rgba(59,130,246,0.12)',
                      color: i === 0
                        ? '#34d399'
                        : i === route.path.length - 1
                          ? '#f87171'
                          : '#93c5fd',
                      border: `1px solid ${i === 0 ? 'rgba(16,185,129,0.3)' : i === route.path.length - 1 ? 'rgba(239,68,68,0.3)' : 'rgba(59,130,246,0.2)'}`,
                    }}>
                      {nodeId}
                    </span>
                    {i < route.path.length - 1 && (
                      <span style={{ fontSize: 10, color: '#334155' }}>→</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Benchmark Result ── */}
      {benchmark && (
        <div className="glass animate-slide-right" style={{
          padding: 14,
          background: 'rgba(139,92,246,0.07)',
          borderColor: 'rgba(139,92,246,0.2)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <BarChart2 size={14} color="#a78bfa" />
            <div className="section-title" style={{ margin: 0, color: '#a78bfa' }}>
              50k Benchmark — {benchmark.algorithm?.toUpperCase()}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <MetricCard icon={Hash}      label="Nodes"          value={benchmark.node_count?.toLocaleString()} color="#a78bfa" />
            <MetricCard icon={GitBranch} label="Edges"          value={benchmark.edge_count?.toLocaleString()} color="#8b5cf6" />
            <MetricCard icon={Clock}     label="Graph Gen"      value={benchmark.graph_generation_ms?.toFixed(0)} color="#06b6d4" unit="ms" />
            <MetricCard icon={Zap}       label="Route Time"     value={benchmark.computation_ms?.toFixed(2)}   color="#f59e0b" unit="ms" />
            <MetricCard icon={TrendingUp} label="Path Length"   value={benchmark.path_length}                  color="#10b981" unit="nodes" />
            <MetricCard icon={Hash}      label="Explored"       value={benchmark.nodes_explored?.toLocaleString()} color="#3b82f6" />
          </div>

          <div style={{
            marginTop: 10,
            padding: '8px 12px',
            background: 'rgba(16,185,129,0.08)',
            border: '1px solid rgba(16,185,129,0.2)',
            borderRadius: 8, fontSize: 12, color: '#34d399',
            fontFamily: 'JetBrains Mono, monospace',
          }}>
            ✓ {benchmark.node_count?.toLocaleString()}-node graph resolved in {benchmark.computation_ms?.toFixed(2)}ms
          </div>
        </div>
      )}
    </div>
  );
}
