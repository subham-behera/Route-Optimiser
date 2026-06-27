// AlternativeRoutes.jsx — Yen's k-shortest paths display

import { Route, TrendingUp, GitBranch } from 'lucide-react';

const ROUTE_STYLES = [
  { color: '#3b82f6', border: 'rgba(59,130,246,0.3)',  bg: 'rgba(59,130,246,0.08)',  dot: '#3b82f6',  label: 'Shortest'       },
  { color: '#f59e0b', border: 'rgba(245,158,11,0.3)',  bg: 'rgba(245,158,11,0.08)',  dot: '#f59e0b',  label: 'Alternative 1'  },
  { color: '#8b5cf6', border: 'rgba(139,92,246,0.3)',  bg: 'rgba(139,92,246,0.08)',  dot: '#8b5cf6',  label: 'Alternative 2'  },
];

export default function AlternativeRoutes({ alternatives, visible, graphData }) {
  if (!visible || !alternatives || alternatives.length === 0) return null;

  return (
    <div className="glass animate-slide-right" style={{ padding: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Route size={13} color="#8b5cf6" />
        <div className="section-title" style={{ margin: 0 }}>Alternative Routes</div>
        <span className="badge badge-purple">{alternatives.length} routes</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {alternatives.map((route, i) => {
          const style = ROUTE_STYLES[i] || ROUTE_STYLES[2];
          return (
            <div
              key={i}
              style={{
                background: style.bg,
                border: `1px solid ${style.border}`,
                borderRadius: 10,
                padding: '10px 12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: style.dot,
                    boxShadow: `0 0 8px ${style.dot}`,
                  }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: style.color }}>{style.label}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span style={{ fontSize: 12, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <TrendingUp size={10} />
                    {route.total_weight}
                  </span>
                  <span style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <GitBranch size={10} />
                    {route.path?.length} nodes
                  </span>
                </div>
              </div>

              {/* Mini path */}
              <div style={{
                fontSize: 11,
                fontFamily: 'JetBrains Mono, monospace',
                color: '#475569',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {route.path?.join(' → ')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
