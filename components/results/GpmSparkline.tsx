'use client';

interface GpmSparklineProps {
  samples: number[];
  peakGpm?: number;
  consistency?: number;
}

export default function GpmSparkline({ samples, peakGpm, consistency }: GpmSparklineProps) {
  if (samples.length < 2) return null;

  const max = Math.max(...samples, 1);
  const peak = peakGpm ?? Math.max(...samples);

  return (
    <div className="gpm-sparkline-wrap" aria-hidden="true">
      <div className="gpm-sparkline-bars">
        {samples.map((value, i) => (
          <span
            key={i}
            className="gpm-sparkline-bar"
            style={{ height: `${Math.max(8, (value / max) * 100)}%` }}
          />
        ))}
      </div>
      <div className="gpm-sparkline-meta">
        <span>Peak {peak} gpm</span>
        {consistency !== undefined && (
          <span>{Math.round(consistency)}% consistency</span>
        )}
      </div>
    </div>
  );
}