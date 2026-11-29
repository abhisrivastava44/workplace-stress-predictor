import { useLocation, useNavigate } from "react-router-dom";
import FactorChart from "../components/FactorChart";
import ProbabilityBars from "../components/ProbabilityBars";
import StressBadge from "../components/StressBadge";
import StressGauge from "../components/StressGauge";

function readSavedResult() {
  try {
    const raw = sessionStorage.getItem("stress_last_result");
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function Result() {
  const location = useLocation();
  const navigate = useNavigate();

  const saved = readSavedResult();
  const result = location.state?.result || saved?.result || null;

  const handleStartOver = () => {
    sessionStorage.removeItem("stress_last_result");
    navigate("/questionnaire");
  };

  if (!result) {
    return (
      <section className="card">
        <h1>No result yet</h1>
        <p className="text-muted">
          Complete the short check-in to see your estimated workplace stress
          level and what may be driving it.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate("/questionnaire")}
        >
          Start check-in
        </button>
      </section>
    );
  }

  const recommendations = Array.isArray(result.recommendations)
    ? result.recommendations
    : [];

  return (
    <div aria-live="polite">
      <section className="card">
        <h1>Your Wellness Insight</h1>
        <StressBadge level={result.predicted_level} />

        <div className="result-summary-grid">
          <div>
            <h3>Class probabilities</h3>
            <p className="text-small text-muted">
              How likely each stress level looks for your answers based on our
              survey model.
            </p>
            <ProbabilityBars probabilities={result.probabilities} />
          </div>

          <div>
            <h3 style={{ textAlign: "center" }}>Overall stress index</h3>
            <StressGauge value={result.stress_index} />
          </div>
        </div>
      </section>

      <section className="card">
        <h2>What may be driving your result</h2>
        <p className="text-small text-muted" style={{ marginBottom: "16px" }}>
          These are the top 5 factors from your answers that pushed your
          estimate higher or lower. Because our model was trained on 68 survey
          responses, this ranking is indicative rather than exact.
        </p>
        <FactorChart factors={result.top_factors} />
      </section>

      <section className="card">
        <h2>Suggestions</h2>
        {recommendations.length > 0 ? (
          <ul className="suggestion-list">
            {recommendations.map((rec, idx) => (
              <li key={rec.feature || idx}>
                {typeof rec === "string" ? rec : rec.text}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted" style={{ marginBottom: 0 }}>
            Personalized suggestions will appear here in the next phase.
          </p>
        )}
      </section>

      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleStartOver}
        >
          Start over
        </button>
      </div>

      {result.disclaimer && (
        <aside className="disclaimer-box" aria-label="Disclaimer">
          {result.disclaimer}
        </aside>
      )}
    </div>
  );
}
