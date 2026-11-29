const LEVELS = [
  { key: "Low", className: "low" },
  { key: "Medium", className: "medium" },
  { key: "High", className: "high" },
];

export default function ProbabilityBars({ probabilities = {} }) {
  return (
    <div className="prob-list">
      {LEVELS.map(({ key, className }) => {
        const raw = Number(probabilities[key] ?? 0);
        const pct = Math.max(0, Math.min(100, Math.round(raw * 100)));
        return (
          <div key={key}>
            <div className="prob-row-header">
              <span>{key}</span>
              <span>{pct}%</span>
            </div>
            <div
              className="prob-track"
              role="progressbar"
              aria-label={`${key} stress probability`}
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`prob-fill ${className}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
