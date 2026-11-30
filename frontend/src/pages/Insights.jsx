import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fetchInsights } from "../api";
import { ErrorCard, LoadingCard } from "../components/StatusViews";

function StressChartTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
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
      <div style={{ fontWeight: 700, marginBottom: "4px" }}>
        {label} (n = {row.n})
      </div>
      <div>Low: {row.LowCount} ({row.Low}%)</div>
      <div>Medium: {row.MediumCount} ({row.Medium}%)</div>
      <div>High: {row.HighCount} ({row.High}%)</div>
    </div>
  );
}

export default function Insights() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchInsights(setSlow);
      setData(res);
    } catch (err) {
      setError(err.message || "Could not load career-level insights.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Career-Level Insights | ManoVeda";
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingCard slow={slow} message="Loading career-level insights..." />;
  }

  if (error) {
    return <ErrorCard message={error} onRetry={load} />;
  }

  if (!data || !Array.isArray(data.levels) || data.levels.length === 0) {
    return (
      <section className="card">
        <h1>No insights available</h1>
        <p className="text-muted">
          No aggregate career-level data was returned by the server.
        </p>
        <button type="button" className="btn btn-primary" onClick={load}>
          Retry
        </button>
      </section>
    );
  }

  const chartData = data.levels.map((lvl) => ({
    name: `${lvl.job_level} (n=${lvl.n})`,
    job_level: lvl.job_level,
    n: lvl.n,
    Low: lvl.stress_percentages.Low ?? 0,
    Medium: lvl.stress_percentages.Medium ?? 0,
    High: lvl.stress_percentages.High ?? 0,
    LowCount: lvl.stress_counts.Low ?? 0,
    MediumCount: lvl.stress_counts.Medium ?? 0,
    HighCount: lvl.stress_counts.High ?? 0,
  }));

  const tests = data.statistical_tests || {};
  const mcP = tests.monte_carlo_p_value;
  const kwP = tests.kruskal_wallis_p_value;
  const noClearDiff = typeof mcP === "number" && mcP >= 0.05;

  return (
    <div>
      <section className="card">
        <div className="whatif-header">
          <div>
            <h1>Career-Level Insights</h1>
            <p className="text-muted" style={{ marginBottom: 0 }}>
              How self-reported stress levels and top model drivers vary across
              Junior, Mid-Manager, and Senior respondents in our {data.total_n}-row
              survey sample.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate("/")}
          >
            Back to Home
          </button>
        </div>
      </section>

      <section className="card">
        <h2>Stress distribution by job level</h2>
        <p className="text-small text-muted">
          Stacked percentages for Low, Medium, and High stress within each job
          level, with exact counts in the summary table below.
        </p>

        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 12, right: 16, left: 0, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E1E8EF" />
              <XAxis dataKey="name" tick={{ fill: "#1F2937", fontSize: 12 }} />
              <YAxis unit="%" domain={[0, 100]} tick={{ fill: "#1F2937", fontSize: 12 }} />
              <Tooltip content={<StressChartTooltip />} />
              <Legend />
              <Bar dataKey="Low" stackId="stress" fill="var(--risk-low)" />
              <Bar dataKey="Medium" stackId="stress" fill="var(--risk-medium)" />
              <Bar dataKey="High" stackId="stress" fill="var(--risk-high)" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="insights-table-wrap">
          <table className="insights-table">
            <thead>
              <tr>
                <th>Job level</th>
                <th>n</th>
                <th>Low</th>
                <th>Medium</th>
                <th>High</th>
                <th>Mean score (0–2)</th>
              </tr>
            </thead>
            <tbody>
              {data.levels.map((lvl) => (
                <tr key={lvl.job_level}>
                  <td><strong>{lvl.job_level}</strong></td>
                  <td>{lvl.n}</td>
                  <td>{lvl.stress_counts.Low} ({lvl.stress_percentages.Low}%)</td>
                  <td>{lvl.stress_counts.Medium} ({lvl.stress_percentages.Medium}%)</td>
                  <td>{lvl.stress_counts.High} ({lvl.stress_percentages.High}%)</td>
                  <td>{lvl.mean_ordinal_stress_score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Statistical test result</h2>
        <p>
          {noClearDiff
            ? `In this ${data.total_n}-response sample, the Monte-Carlo permutation test (p = ${mcP}, Cramer's V = ${tests.cramers_v}) and Kruskal-Wallis test (p = ${kwP}) show no clear statistical difference in overall stress levels across job levels. Even though Senior respondents had a higher share of High stress in raw percentages, small group sizes mean this difference could easily occur by chance.`
            : `In this ${data.total_n}-response sample, the Monte-Carlo permutation test (p = ${mcP}, Cramer's V = ${tests.cramers_v}) and Kruskal-Wallis test (p = ${kwP}) suggest stress levels may differ across job levels.`}
        </p>
        <p className="text-small text-muted" style={{ marginBottom: 0 }}>
          Monte-Carlo chi-square ({tests.monte_carlo_permutations} permutations):
          stat = {tests.chi2_statistic}, p = {mcP}, Cramer&apos;s V = {tests.cramers_v}.
          Kruskal-Wallis: H = {tests.kruskal_wallis_statistic}, p = {kwP}.
        </p>
      </section>

      <section className="card">
        <h2>Top 5 indicative drivers per job level</h2>
        <p className="text-small text-muted">
          Ranked by mean absolute SHAP stress push across the respondents in
          each group (indicative only).
        </p>
        <div className="drivers-grid">
          {data.levels.map((lvl) => {
            const drivers = data.top_drivers_by_level?.[lvl.job_level] || [];
            return (
              <div key={lvl.job_level} className="driver-panel">
                <h3>
                  {lvl.job_level} <span className="text-small text-muted">(n = {lvl.n})</span>
                </h3>
                <ol className="driver-list">
                  {drivers.map((d) => (
                    <li key={d.feature}>
                      <span>{d.label}</span>
                      <span className="text-small text-muted">
                        mean |push| {d.mean_abs_stress_push.toFixed(3)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card caveats-card" aria-label="Important caveats">
        <h2>Important caveats</h2>
        <ul className="suggestion-list">
          {(data.caveats || []).map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
