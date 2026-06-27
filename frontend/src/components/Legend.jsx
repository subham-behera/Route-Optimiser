// Legend.jsx — Color legend and DSA info

export default function Legend() {
  const nodes = [
    { color: '#10b981', label: 'Source', glow: '#10b981' },
    { color: '#ef4444', label: 'Destination', glow: '#ef4444' },
    { color: '#3b82f6', label: 'Shortest Path', glow: '#3b82f6' },
    { color: '#f59e0b', label: 'Alternative 1', glow: '#f59e0b' },
    { color: '#8b5cf6', label: 'Alternative 2', glow: '#8b5cf6' },
    { color: '#334155', label: 'Unvisited', glow: 'transparent' },
  ];

  const edges = [
    { dash: false, color: '#3b82f6', label: 'Active Route' },
    { dash: true,  color: 'rgba(239,68,68,0.6)', label: 'Road Closure' },
    { dash: false, color: 'rgba(148,163,184,0.25)', label: 'Normal Road' },
  ];

  return (
    <div className="glass" style={{ padding: 14 }}>
      <div className="section-title">Legend</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>

        <div style={{ fontSize: 10, color: '#334155', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>Nodes</div>
        {nodes.map(n => (
          <div key={n.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 10, height: 10, borderRadius: '50%',
              background: n.color,
              boxShadow: `0 0 6px ${n.glow}`,
              flexShrink: 0,
            }} />
            <span style={{ fontSize: 12, color: '#64748b' }}>{n.label}</span>
          </div>
        ))}

        <div className="divider" />

        <div style={{ fontSize: 10, color: '#334155', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>Edges</div>
        {edges.map(e => (
          <div key={e.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width={24} height={8}>
              <line
                x1={0} y1={4} x2={24} y2={4}
                stroke={e.color}
                strokeWidth={2}
                strokeDasharray={e.dash ? '4 3' : undefined}
              />
            </svg>
            <span style={{ fontSize: 12, color: '#64748b' }}>{e.label}</span>
          </div>
        ))}

        <div className="divider" />

        <div style={{ fontSize: 10, color: '#334155', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 2 }}>Interactions</div>
        {[
          ['Scroll', 'Zoom in/out'],
          ['Drag', 'Pan the map'],
          ['Click node', 'Select src/dst'],
          ['Click edge', 'Toggle closure'],
        ].map(([key, val]) => (
          <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{
              fontSize: 11, fontFamily: 'JetBrains Mono, monospace',
              color: '#3b82f6', background: 'rgba(59,130,246,0.1)',
              border: '1px solid rgba(59,130,246,0.2)',
              borderRadius: 4, padding: '1px 6px',
            }}>{key}</span>
            <span style={{ fontSize: 11, color: '#475569' }}>{val}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
