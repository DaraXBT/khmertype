'use client';

import { CURRENT_METRICS_VERSION } from '@/lib/metrics-version';
import type { SavedResult } from '@/types/results';

interface ProgressChartProps {
  /** Saved results, newest first (as storage.getResults returns them). */
  results: SavedResult[];
}

const W = 560;
const H = 120;
const PAD_LEFT = 36;
const PAD_RIGHT = 12;
const PAD_TOP = 10;
const PAD_BOTTOM = 22;
const MAX_POINTS = 30;
const MIN_POINTS = 3;

const round1 = (n: number) => Math.round(n * 10) / 10;

export default function ProgressChart({ results }: ProgressChartProps) {
  // Only v3 scores are comparable to each other; chronological, capped.
  const points = results
    .filter((r) => r.metricsVersion === CURRENT_METRICS_VERSION)
    .slice(0, MAX_POINTS)
    .reverse();

  if (points.length < MIN_POINTS) return null;

  const values = points.map((r) => r.stats.gpm);
  const max = Math.max(...values, 1);
  const niceMax = Math.max(20, Math.ceil(max / 20) * 20);

  const xFor = (i: number) => PAD_LEFT + (i / (points.length - 1)) * (W - PAD_LEFT - PAD_RIGHT);
  const yFor = (v: number) => PAD_TOP + (1 - v / niceMax) * (H - PAD_TOP - PAD_BOTTOM);

  const path = values
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${round1(xFor(i))} ${round1(yFor(v))}`)
    .join(' ');
  const baseline = H - PAD_BOTTOM;
  const area = `${path} L ${round1(xFor(values.length - 1))} ${baseline} L ${round1(xFor(0))} ${baseline} Z`;

  const firstDate = new Date(points[0].timestamp).toLocaleDateString();
  const lastDate = new Date(points[points.length - 1].timestamp).toLocaleDateString();

  return (
    <figure className="gpm-chart-wrap" aria-hidden="true">
      <svg
        key={values.join('|')}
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
        <path className="gpm-chart-area" d={area} />
        <path className="gpm-chart-line" d={path} pathLength={1} />
        {values.map((v, i) => (
          <circle
            key={i}
            className="gpm-chart-dot"
            style={{ animationDelay: `${round1(0.15 + (i / (values.length - 1)) * 0.7)}s` }}
            cx={round1(xFor(i))}
            cy={round1(yFor(v))}
            r={2.2}
          />
        ))}
        <text className="gpm-chart-label" x={PAD_LEFT} y={H - 6}>
          {firstDate}
        </text>
        <text className="gpm-chart-label" x={W - PAD_RIGHT} y={H - 6} textAnchor="end">
          {lastDate}
        </text>
      </svg>
      <figcaption className="gpm-sparkline-meta">
        <span>gpm across your last {points.length} tests</span>
      </figcaption>
    </figure>
  );
}
