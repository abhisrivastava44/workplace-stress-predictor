import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchMeta, postPredict } from "../api";
import { ErrorCard, LoadingCard } from "../components/StatusViews";

const SECTION_ORDER = ["About you", "Work", "Family and money", "Lifestyle"];

export default function Questionnaire() {
  const navigate = useNavigate();

  const [meta, setMeta] = useState(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [slowMeta, setSlowMeta] = useState(false);
  const [metaError, setMetaError] = useState("");

  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState({});

  const [submitting, setSubmitting] = useState(false);
  const [slowSubmit, setSlowSubmit] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const loadMeta = useCallback(async () => {
    setLoadingMeta(true);
    setMetaError("");
    try {
      const data = await fetchMeta(setSlowMeta);
      setMeta(data);
    } catch (err) {
      setMetaError(err.message || "Could not load questionnaire fields.");
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    document.title = "Check-In | ManoVeda";
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const sections = useMemo(() => {
    if (!meta?.features?.length) return [];
    const grouped = new Map();
    for (const sec of SECTION_ORDER) {
      grouped.set(sec, []);
    }
    for (const feat of meta.features) {
      const sec = feat.section || "Other";
      if (!grouped.has(sec)) {
        grouped.set(sec, []);
      }
      grouped.get(sec).push(feat);
    }
    const list = [];
    for (const [name, items] of grouped.entries()) {
      if (items.length > 0) {
        list.push({ name, items });
      }
    }
    return list;
  }, [meta]);

  const totalSteps = sections.length + 1; // 4 question sections + 1 Review step
  const isReviewStep = stepIndex === sections.length;
  const currentSection = !isReviewStep ? sections[stepIndex] : null;

  const isCurrentStepComplete = useMemo(() => {
    if (!currentSection) return true;
    return currentSection.items.every((feat) => Boolean(answers[feat.name]));
  }, [currentSection, answers]);

  const allAnswered = useMemo(() => {
    if (!meta?.features?.length) return false;
    return meta.features.every((feat) => Boolean(answers[feat.name]));
  }, [meta, answers]);

  const handleSelect = (name, value) => {
    setAnswers((prev) => ({ ...prev, [name]: value }));
  };

  const handleBack = () => {
    setSubmitError("");
    setStepIndex((prev) => Math.max(0, prev - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleNext = () => {
    if (!isCurrentStepComplete) return;
    setStepIndex((prev) => Math.min(totalSteps - 1, prev + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleEditSection = (secIndex) => {
    setSubmitError("");
    setStepIndex(secIndex);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async () => {
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await postPredict(answers, setSlowSubmit);
      sessionStorage.setItem(
        "stress_last_result",
        JSON.stringify({ result, answers })
      );
      navigate("/result", { state: { result, answers } });
    } catch (err) {
      setSubmitError(err.message || "Could not get your stress estimate.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingMeta) {
    return <LoadingCard slow={slowMeta} message="Loading questionnaire..." />;
  }

  if (metaError) {
    return <ErrorCard message={metaError} onRetry={loadMeta} />;
  }

  if (!sections.length) {
    return (
      <ErrorCard
        title="No questions found"
        message="The server returned an empty question list."
        onRetry={loadMeta}
      />
    );
  }

  if (submitting) {
    return (
      <LoadingCard
        slow={slowSubmit}
        message="Calculating your estimated stress level and top factors..."
      />
    );
  }

  const progressPct = Math.round(((stepIndex + 1) / totalSteps) * 100);
  const stepTitle = isReviewStep ? "Review your answers" : currentSection.name;

  return (
    <div>
      <div className="progress-sticky" role="region" aria-label="Check-in progress">
        <div className="progress-sticky-inner">
          <div className="progress-header">
            <strong>
              Step {stepIndex + 1} of {totalSteps}: {stepTitle}
            </strong>
            <span className="text-muted">{progressPct}%</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Questionnaire progress"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: "16px" }}>

        {!isReviewStep && currentSection && (
          <div>
            <h2>{currentSection.name}</h2>
            {currentSection.items.map((feat) => {
              const value = answers[feat.name] || "";
              const useRadio = feat.options.length <= 5;

              if (useRadio) {
                return (
                  <div key={feat.name} className="question-block">
                    <fieldset className="question-fieldset">
                      <legend className="question-legend">
                        {feat.question_text}
                      </legend>
                      <div className="radio-grid">
                        {feat.options.map((opt, idx) => {
                          const inputId = `${feat.name}-${idx}`;
                          const checked = value === opt;
                          return (
                            <label
                              key={opt}
                              htmlFor={inputId}
                              className={`radio-card ${checked ? "selected" : ""}`}
                            >
                              <input
                                id={inputId}
                                type="radio"
                                name={feat.name}
                                value={opt}
                                checked={checked}
                                onChange={() => handleSelect(feat.name, opt)}
                              />
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  </div>
                );
              }

              return (
                <div key={feat.name} className="question-block">
                  <label htmlFor={feat.name} className="question-label">
                    {feat.question_text}
                  </label>
                  <select
                    id={feat.name}
                    className="select-input"
                    value={value}
                    onChange={(e) => handleSelect(feat.name, e.target.value)}
                  >
                    <option value="">Select an option...</option>
                    {feat.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}

            <div className="step-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleBack}
                disabled={stepIndex === 0}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleNext}
                disabled={!isCurrentStepComplete}
              >
                {stepIndex === sections.length - 1 ? "Review" : "Next"}
              </button>
            </div>
          </div>
        )}

        {isReviewStep && (
          <div>
            <h2>Review your answers</h2>
            <p className="text-muted">
              Check your answers below or edit any section before getting your
              estimate.
            </p>

            {submitError && (
              <div style={{ marginBottom: "16px" }}>
                <ErrorCard
                  title="Could not submit check-in"
                  message={submitError}
                  onRetry={handleSubmit}
                />
              </div>
            )}

            {sections.map((sec, secIdx) => (
              <div key={sec.name} className="review-section">
                <div className="review-section-header">
                  <h3>{sec.name}</h3>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => handleEditSection(secIdx)}
                  >
                    Edit
                  </button>
                </div>
                <ul className="review-list">
                  {sec.items.map((feat) => (
                    <li key={feat.name} className="review-item">
                      <span>{feat.display_label}</span>
                      <span className="review-answer">
                        {answers[feat.name] || "Not answered"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="step-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleBack}
              >
                Back
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={!allAnswered}
              >
                Get my result
              </button>
            </div>
          </div>
        )}
      </div>

      {meta?.disclaimer && (
        <aside className="disclaimer-box" aria-label="Disclaimer">
          {meta.disclaimer}
        </aside>
      )}
    </div>
  );
}
