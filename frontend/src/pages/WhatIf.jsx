import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { fetchMeta, postWhatIf } from "../api";
import ProbabilityBars from "../components/ProbabilityBars";
import { ErrorCard, LoadingCard } from "../components/StatusViews";
import StressBadge from "../components/StressBadge";

function readSavedAnswers() {
  try {
    const raw = sessionStorage.getItem("stress_last_result");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.answers || null;
  } catch {
    return null;
  }
}

export default function WhatIf() {
  const location = useLocation();
  const navigate = useNavigate();

  const baseAnswers = useMemo(
    () => location.state?.answers || readSavedAnswers(),
    [location.state]
  );

  const [meta, setMeta] = useState(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [slowMeta, setSlowMeta] = useState(false);
  const [metaError, setMetaError] = useState("");

  const [scenarioAnswers, setScenarioAnswers] = useState(() =>
    baseAnswers ? { ...baseAnswers } : {}
  );

  const [whatIfData, setWhatIfData] = useState(null);
  const [loadingSim, setLoadingSim] = useState(false);
  const [slowSim, setSlowSim] = useState(false);
  const [simError, setSimError] = useState("");
  const [retryToken, setRetryToken] = useState(0);

  const loadMeta = useCallback(async () => {
    setLoadingMeta(true);
    setMetaError("");
    try {
      const data = await fetchMeta(setSlowMeta);
      setMeta(data);
    } catch (err) {
      setMetaError(err.message || "Could not load feature options.");
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    document.title = "What-If Simulator | ManoVeda";
  }, []);

  useEffect(() => {
    if (baseAnswers) {
      loadMeta();
    }
  }, [baseAnswers, loadMeta]);

  const changes = useMemo(() => {
    if (!baseAnswers || !meta?.features) return {};
    const diff = {};
    for (const feat of meta.features) {
      if (!feat.modifiable) continue;
      const cur = scenarioAnswers[feat.name];
      if (cur && cur !== baseAnswers[feat.name]) {
        diff[feat.name] = cur;
      }
    }
    return diff;
  }, [baseAnswers, meta, scenarioAnswers]);

  useEffect(() => {
    if (!baseAnswers || !meta) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoadingSim(true);
      setSimError("");
      try {
        const res = await postWhatIf(baseAnswers, changes, setSlowSim);
        if (!cancelled) {
          setWhatIfData(res);
        }
      } catch (err) {
        if (!cancelled) {
          setSimError(err.message || "Could not run What-If simulation.");
        }
      } finally {
        if (!cancelled) {
          setLoadingSim(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [baseAnswers, meta, changes, retryToken]);

  if (!baseAnswers) {
    return <Navigate to="/questionnaire" replace />;
  }

  if (loadingMeta) {
    return <LoadingCard slow={slowMeta} message="Loading What-If simulator..." />;
  }

  if (metaError) {
    return <ErrorCard message={metaError} onRetry={loadMeta} />;
  }

  const handleFieldChange = (name, value) => {
    setScenarioAnswers((prev) => ({ ...prev, [name]: value }));
  };

  const handleResetAll = () => {
    setScenarioAnswers({ ...baseAnswers });
  };

  const changedCount = Object.keys(changes).length;
  const modifiableFeatures = meta.features.filter((f) => f.modifiable);
  const nonModifiableFeatures = meta.features.filter((f) => !f.modifiable);

  const delta = whatIfData ? whatIfData.delta_stress_index : 0;
  const deltaVariant = delta < 0 ? "better" : delta > 0 ? "worse" : "neutral";
  const deltaArrow = delta < 0 ? "↓" : delta > 0 ? "↑" : "→";
  const deltaText =
    delta < 0
      ? `Estimated stress index dropped by ${Math.abs(delta).toFixed(1)} points (lower is better)`
      : delta > 0
        ? `Estimated stress index increased by ${Math.abs(delta).toFixed(1)} points`
        : "No change in estimated stress index (0.0 points)";

  return (
    <div>
      <section className="card">
        <div className="whatif-header">
          <div>
            <h1>What-If Simulator</h1>
            <p className="text-muted" style={{ marginBottom: 0 }}>
              Adjust modifiable work and lifestyle habits on the left to see how
              the model&apos;s estimate changes on the right.
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetAll}
              disabled={changedCount === 0}
            >
              Reset changes
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/result")}
            >
              Back to result
            </button>
          </div>
        </div>
      </section>

      <div className="whatif-grid">
        {/* Left column: modifiable controls + read-only non-modifiable */}
        <section className="card" aria-label="Adjust habits">
          <h2>Small changes to explore</h2>
          <p className="text-small text-muted">
            {changedCount === 0
              ? "No fields changed yet."
              : `${changedCount} field${changedCount === 1 ? "" : "s"} changed from your check-in.`}
          </p>

          <div className="whatif-controls">
            {modifiableFeatures.map((feat) => {
              const currentVal = scenarioAnswers[feat.name] || baseAnswers[feat.name];
              const isChanged = currentVal !== baseAnswers[feat.name];
              const selectId = `whatif-${feat.name}`;

              return (
                <div
                  key={feat.name}
                  className={`whatif-field ${isChanged ? "whatif-field-changed" : ""}`}
                >
                  <div className="whatif-field-top">
                    <label htmlFor={selectId} className="whatif-label">
                      {feat.display_label}
                    </label>
                    {isChanged && <span className="changed-pill">Changed</span>}
                  </div>
                  <select
                    id={selectId}
                    className="select-input"
                    value={currentVal}
                    onChange={(e) => handleFieldChange(feat.name, e.target.value)}
                  >
                    {feat.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {isChanged && (
                    <div className="text-small text-muted" style={{ marginTop: "6px" }}>
                      Original: {baseAnswers[feat.name]}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <h3 style={{ marginTop: "24px" }}>Fixed background factors (read-only)</h3>
          <ul className="readonly-list">
            {nonModifiableFeatures.map((feat) => (
              <li key={feat.name} className="readonly-item">
                <span className="text-muted">{feat.display_label}</span>
                <strong>{baseAnswers[feat.name]}</strong>
              </li>
            ))}
          </ul>
        </section>

        {/* Right column: Before vs After */}
        <div aria-live="polite">
          {simError ? (
            <ErrorCard
              title="Could not update What-If estimate"
              message={simError}
              onRetry={() => setRetryToken((t) => t + 1)}
            />
          ) : loadingSim && !whatIfData ? (
            <LoadingCard slow={slowSim} message="Calculating scenario..." />
          ) : whatIfData ? (
            <>
              <div className={`card delta-banner ${deltaVariant}`}>
                <span className="delta-arrow" aria-hidden="true">
                  {deltaArrow}
                </span>
                <div>
                  <div style={{ fontWeight: 700 }}>{deltaText}</div>
                  {loadingSim && (
                    <div className="text-small">
                      {slowSim ? "Waking up the server..." : "Updating estimate..."}
                    </div>
                  )}
                </div>
              </div>

              <div className="before-after-grid">
                <section className="card">
                  <h2>Before</h2>
                  <StressBadge level={whatIfData.baseline.predicted_level} />
                  <p className="stress-index-line">
                    Stress index: <strong>{Math.round(whatIfData.baseline.stress_index)}</strong> / 100
                  </p>
                  <ProbabilityBars probabilities={whatIfData.baseline.probabilities} />
                </section>

                <section className="card">
                  <h2>After</h2>
                  <StressBadge level={whatIfData.scenario.predicted_level} />
                  <p className="stress-index-line">
                    Stress index: <strong>{Math.round(whatIfData.scenario.stress_index)}</strong> / 100
                  </p>
                  <ProbabilityBars probabilities={whatIfData.scenario.probabilities} />
                </section>
              </div>

              <aside className="disclaimer-box" style={{ marginTop: 0 }}>
                {whatIfData.note}
              </aside>
            </>
          ) : null}
        </div>
      </div>

      {meta.disclaimer && (
        <aside className="disclaimer-box" aria-label="Disclaimer">
          {meta.disclaimer}
        </aside>
      )}
    </div>
  );
}
