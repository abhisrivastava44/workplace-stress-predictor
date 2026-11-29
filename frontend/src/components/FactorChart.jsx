import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function getStrengthLabel(absImpact, maxAbsImpact) {
  if (maxAbsImpact <= 0) return "Slight";
  const ratio = absImpact / maxAbsImpact;
  if (ratio >= 0.7) return "Strong";
  if (ratio >= 0.35) return "Moderate";
  return "Slight";
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  const dirText =
    item.direction === "increases"
      ? "Pushes toward higher stress"
      : "Pushes toward lower stress";

  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "10px",
        padding: "10px 12px",
        boxShadow: "var(--shadow-card)",
        fontSize: "13px",
      }}
    >
      <div style={{ fontWeight: 600 }}>{item.label}</div>
      <div className="text-muted">Your answer: {item.value}</div>
      <div style={{ marginTop: "4px", fontWeight: 600 }}>
        {dirText} ({item.strength})
      </div>
    </div>
  );
}

export default function FactorChart({ factors = [] }) {
  if (!factors.length) {
    return (
      <p className="text-muted">
        No factor breakdown was returned for this estimate.
      </p>
    );
  }

  const maxAbs = Math.max(...factors.map((f) => Math.abs(Number(f.impact) || 0)), 1e-9);

  // Normalize bar length to [-100, 100] relative to the largest factor so
  // relative size is visual without exposing raw numeric SHAP values.
  const chartData = factors.map((f) => {
    const absImp = Math.abs(Number(f.impact) || 0);
    const relative = Math.round((absImp / maxAbs) * 100);
    const signedRelative = f.direction === "increases" ? relative : -relative;
    return {
      ...f,
      signedRelative,
      strength: getStrengthLabel(absImp, maxAbs),
      shortName: f.label,
    };
  });

  return (
    <div>
      <div className="chart-legend" aria-hidden="true">
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "var(--shap-increases)" }} />
          Increases estimated stress
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "var(--shap-reduces)" }} />
          Reduces estimated stress
        </span>
      </div>

      <div style={{ width: "100%", height: 280 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 8, right: 16, left: 8, bottom: 8 }}
          >
            <XAxis type="number" domain={[-105, 105]} hide />
            <YAxis
              type="category"
              dataKey="shortName"
              width={145}
              tick={{ fill: "#1F2937", fontSize: 13 }}
            />
            <ReferenceLine x={0} stroke="#9CA3AF" />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="signedRelative" radius={[6, 6, 6, 6]}>
              {chartData.map((entry) => (
                <Cell
                  key={entry.feature}
                  fill={
                    entry.direction === "increases"
                      ? "var(--shap-increases)"
                      : "var(--shap-reduces)"
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <ul className="factor-list" aria-label="Top contributing factors">
        {chartData.map((item) => (
          <li key={item.feature} className="factor-row">
            <div>
              <strong>{item.label}</strong>
              <div className="text-small text-muted">Your answer: {item.value}</div>
            </div>
            <span className={`factor-pill ${item.direction}`}>
              {item.strength} · {item.direction === "increases" ? "Increases" : "Reduces"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
