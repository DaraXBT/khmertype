'use client';

import { GPM_SAMPLE_WINDOW_MS } from '@/lib/typing-metrics';

interface GpmChartProps {
  samples: number[];
  peakGpm?: number;
  consistency?: number;
  /** Personal best before this run: drawn as a dashed reference line. */
  previousBestGpm?: number;
}

const W = 560;
const H = 150;
const PAD_LEFT = 36;
const PAD_RIGHT = 12;
const PAD_TOP = 10;
const PAD_BOTTOM = 24;
const WINDOW_SECONDS = GPM_SAMPLE_WINDOW_MS / 1000;

const round1 = (n: number) => Math.round(n * 10) / 10;

function clampY(y: number): number {
  return Math.min(H - PAD_BOTTOM, Math.max(PAD_TOP, y));
}

/** Catmull-Rom spline through the sample points, rendered as cubic beziers. */
function smoothPath(pts: Array<[number, number]>): string {
  let d = `M ${round1(pts[0][0])} ${round1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = clampY(p1[1] + (p2[1] - p0[1]) / 6);
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = clampY(p2[1] - (p3[1] - p1[1]) / 6);
    d += ` C ${round1(c1x)} ${round1(c1y)}, ${round1(c2x)} ${round1(c2y)}, ${round1(p2[0])} ${round1(p2[1])}`;
  }
  return d;
}

export default function GpmChart({ samples, peakGpm, consistency, previousBestGpm }: GpmChartProps) {
  if (samples.length < 2) return null;

  const pb = previousBestGpm !== undefined && previousBestGpm > 0 ? previousBestGpm : null;
  const max = Math.max(...samples, pb ?? 0, 1);
  const peak = peakGpm ?? Math.max(...samples);
  const niceMax = Math.max(20, Math.ceil(max / 20) * 20);

  const xFor = (i: number) => PAD_LEFT + (i / (samples.length - 1)) * (W - PAD_LEFT - PAD_RIGHT);
  const yFor = (v: number) => PAD_TOP + (1 - v / niceMax) * (H - PAD_TOP - PAD_BOTTOM);
  const pts = samples.map((v, i): [number, number] => [xFor(i), yFor(v)]);

  const linePath = smoothPath(pts);
  const baseline = H - PAD_BOTTOM;
  const areaPath = `${linePath} L ${round1(pts[pts.length - 1][0])} ${baseline} L ${round1(pts[0][0])} ${baseline} Z`;

  const lastDelay = 0.7;

  return (
    <figure className="gpm-chart-wrap" aria-hidden="true">
      <svg
        key={samples.join('|')}
        className="gpm-chart"
        viewBox={`0 0 ${W} ${H}`}
        role="presentation"
        focusable="false"
      >
        {[0, 0.5, 1].map((t) => {
          const y = round1(yFor(t * niceMax));
          return (
            <g key={t}>
              <line className="gpm-chart-grid" x1={PAD_LEFT} y1={y} x2={W - PAD_RIGHT} y2={y} />
              <text className="gpm-chart-label" x={PAD_LEFT - 7} y={y + 3} textAnchor="end">
                {Math.round(t * niceMax)}
              </text>
            </g>
          );
        })}
        {pb !== null && (
          <g>
            <line
              className="gpm-chart-pb"
              x1={PAD_LEFT}
              y1={round1(yFor(pb))}
              x2={W - PAD_RIGHT}
              y2={round1(yFor(pb))}
            />
            <text
              className="gpm-chart-label"
              x={W - PAD_RIGHT}
              y={round1(yFor(pb)) - 4}
              textAnchor="end"
            >
              PB {pb}
            </text>
          </g>
        )}
        <path className="gpm-chart-area" d={areaPath} />
        <path className="gpm-chart-line" d={linePath} pathLength={1} />
        {pts.map(([x, y], i) => (
          <circle
            key={i}
            className="gpm-chart-dot"
            style={{ animationDelay: `${round1(0.15 + (i / (pts.length - 1)) * lastDelay)}s` }}
            cx={round1(x)}
            cy={round1(y)}
            r={2.6}
          />
        ))}
        <text className="gpm-chart-label" x={PAD_LEFT} y={H - 7}>
          {WINDOW_SECONDS}s
        </text>
        <text className="gpm-chart-label" x={W - PAD_RIGHT} y={H - 7} textAnchor="end">
          {samples.length * WINDOW_SECONDS}s
        </text>
      </svg>
      <figcaption className="gpm-sparkline-meta">
        <span>Peak {peak} gpm</span>
        {consistency !== undefined && (
          <span>{Math.round(consistency)}% consistency</span>
        )}
      </figcaption>
    </figure>
  );
}
