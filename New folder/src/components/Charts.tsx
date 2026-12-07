import { useState } from 'react';

export interface RevenuePoint {
  month: string;
  revenue: number;
  sixMonth: number;
  oneYear: number;
}

export interface GrowthPoint {
  month: string;
  active: number;
  checkins: number;
}

export function RevenueBarChart({ data }: { data: RevenuePoint[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(6000, ...data.map((d) => d.revenue));
  const ticks = [0, Math.round(maxVal * 0.25), Math.round(maxVal * 0.5), Math.round(maxVal * 0.75), maxVal];

  return (
    <div style={{ width: '100%' }}>
      <div style={{ position: 'relative', height: 220, paddingTop: 18, paddingBottom: 26 }}>
        {ticks.map((t) => (
          <div
            key={t}
            style={{
              position: 'absolute',
              left: 44,
              right: 0,
              bottom: `${26 + (t / maxVal) * 176}px`,
              borderBottom: '1px dashed rgba(255,255,255,0.08)',
              display: 'flex',
              alignItems: 'flex-end',
            }}
          >
            <span
              className="font-mono"
              style={{
                position: 'absolute',
                left: -42,
                bottom: -7,
                fontSize: '0.68rem',
                color: 'var(--text-muted)',
              }}
            >
              ${(t / 1000).toFixed(1)}k
            </span>
          </div>
        ))}

        <div
          style={{
            position: 'absolute',
            left: 48,
            right: 8,
            top: 8,
            bottom: 26,
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, 1fr)`,
            gap: '12px',
            alignItems: 'end',
          }}
        >
          {data.map((item, idx) => {
            const pct = Math.min(100, Math.round((item.revenue / maxVal) * 100));
            const isHovered = hovered === idx;
            return (
              <div
                key={item.month}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  position: 'relative',
                  cursor: 'pointer',
                }}
              >
                {isHovered && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: `calc(${pct}% + 8px)`,
                      background: '#1c212c',
                      border: '1px solid rgba(225,29,42,0.5)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      fontSize: '0.72rem',
                      whiteSpace: 'nowrap',
                      zIndex: 10,
                      boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
                    }}
                  >
                    <div className="font-mono" style={{ fontWeight: 700, color: '#fff' }}>
                      ${item.revenue.toLocaleString()}
                    </div>
                    <div className="font-mono" style={{ color: '#94a3b8' }}>
                      6M: ${item.sixMonth} · 1Y: ${item.oneYear}
                    </div>
                  </div>
                )}
                <div
                  style={{
                    width: '100%',
                    maxWidth: 42,
                    height: `${Math.max(pct, 4)}%`,
                    background: isHovered
                      ? 'linear-gradient(180deg, #ff3b47 0%, #e11d2a 100%)'
                      : 'linear-gradient(180deg, #e11d2a 0%, #99111b 100%)',
                    borderRadius: '6px 6px 2px 2px',
                    transition: 'all 0.2s ease',
                    boxShadow: isHovered ? '0 0 18px rgba(225,29,42,0.45)' : 'none',
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    bottom: -22,
                    fontSize: '0.72rem',
                    color: isHovered ? '#fff' : 'var(--text-secondary)',
                    fontWeight: 600,
                  }}
                >
                  {item.month}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MembershipGrowthChart({ data }: { data: GrowthPoint[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const width = 460;
  const height = 190;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const maxVal = Math.max(...data.map((d) => d.active), 65);
  const minVal = 0;

  const points = data.map((d, idx) => {
    const denom = Math.max(data.length - 1, 1);
    const x = padL + (idx / denom) * (width - padL - padR);
    const y = height - padB - ((d.active - minVal) / (maxVal - minVal)) * (height - padT - padB);
    return { ...d, x, y };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');
  const area =
    points.length > 0
      ? `${padL},${height - padB} ${polyline} ${points[points.length - 1].x},${height - padB}`
      : '';

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 220, overflow: 'visible' }}>
        <defs>
          <linearGradient id="growthArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e11d2a" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#e11d2a" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0, 20, 40, 60].map((tick) => {
          const y = height - padB - ((tick - minVal) / (maxVal - minVal)) * (height - padT - padB);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray="4 4"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fill="#64748b"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {area && <polygon points={area} fill="url(#growthArea)" />}
        {polyline && (
          <polyline
            fill="none"
            stroke="#e11d2a"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}

        {points.map((p, idx) => (
          <g
            key={p.month}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hovered === idx ? 6.5 : 4.5}
              fill={hovered === idx ? '#fff' : '#e11d2a'}
              stroke="#e11d2a"
              strokeWidth="2.5"
            />
            <text
              x={p.x}
              y={height - 6}
              textAnchor="middle"
              fill={hovered === idx ? '#fff' : '#94a3b8'}
              fontSize="11"
              fontWeight="600"
            >
              {p.month}
            </text>
          </g>
        ))}
      </svg>

      {hovered !== null && points[hovered] && (
        <div
          className="font-mono"
          style={{
            position: 'absolute',
            top: 8,
            right: 12,
            background: '#1c212c',
            border: '1px solid rgba(225,29,42,0.5)',
            borderRadius: 8,
            padding: '6px 10px',
            fontSize: '0.75rem',
          }}
        >
          <strong>{points[hovered].month}:</strong> {points[hovered].active} Active Members ·{' '}
          {points[hovered].checkins} Check-ins
        </div>
      )}
    </div>
  );
}
