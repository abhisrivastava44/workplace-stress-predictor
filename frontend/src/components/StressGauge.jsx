export default function StressGauge({ value = 0 }) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  const rounded = Math.round(clamped);

  // Semicircle arc from (20, 100) to (180, 100), radius = 80
  const radius = 80;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  const color =
    clamped < 34
      ? "var(--risk-low)"
      : clamped < 67
        ? "var(--risk-medium)"
        : "var(--risk-high)";

  return (
    <div className="gauge-wrap">
      <svg
        width="220"
        height="130"
        viewBox="0 0 200 120"
        role="img"
        aria-label={`Stress index ${rounded} out of 100`}
      >
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="var(--border)"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke={color}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
        <text
          x="100"
          y="88"
          textAnchor="middle"
          fontSize="30"
          fontWeight="700"
          fill="var(--text)"
        >
          {rounded}
        </text>
        <text
          x="100"
          y="108"
          textAnchor="middle"
          fontSize="12"
          fill="var(--text-muted)"
        >
          Stress index (0–100)
        </text>
      </svg>
    </div>
  );
}
