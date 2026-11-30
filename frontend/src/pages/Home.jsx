import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchMeta } from "../api";
import { ErrorCard, LoadingCard } from "../components/StatusViews";

export default function Home() {
  const navigate = useNavigate();
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchMeta(setSlow);
      setMeta(data);
    } catch (err) {
      setError(err.message || "Failed to load check-in information.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <LoadingCard slow={slow} message="Preparing your check-in..." />;
  }

  if (error) {
    return <ErrorCard message={error} onRetry={load} />;
  }

  if (!meta) {
    return (
      <ErrorCard
        title="No check-in metadata available"
        message="The server returned an empty response."
        onRetry={load}
      />
    );
  }

  return (
    <section className="card card-hero">
      <h1>Workplace Stress Check-In</h1>
      <p className="text-muted" style={{ fontSize: "18px", marginBottom: "24px" }}>
        Answer 27 quick questions about your work, family, and daily habits to
        get an estimated stress level and see what may be driving it.
      </p>

      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => navigate("/questionnaire")}
        >
          Start check-in
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => navigate("/insights")}
        >
          View career-level insights
        </button>
      </div>

      {meta.disclaimer && (
        <aside className="disclaimer-box" aria-label="Disclaimer">
          {meta.disclaimer}
        </aside>
      )}
    </section>
  );
}
