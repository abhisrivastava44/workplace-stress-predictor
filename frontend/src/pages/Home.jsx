import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchModelInfo } from "../api";

export default function Home() {
  const [modelInfo, setModelInfo] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [infoFailed, setInfoFailed] = useState(false);

  useEffect(() => {
    document.title = "Home | ManoVeda";
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingInfo(true);
    setInfoFailed(false);
    fetchModelInfo()
      .then((data) => {
        if (!cancelled) {
          setModelInfo(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setInfoFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingInfo(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const surveyCount = modelInfo?.dataset_rows ?? 68;

  return (
    <div>
      {/* Hero */}
      <section className="card card-hero hero-section">
        <div className="hero-content">
          <h1>Understand what may be driving your workplace stress</h1>
          <p className="text-muted" style={{ fontSize: "17px", marginBottom: 0 }}>
            Answer 27 short questions about your work, family, and daily habits to
            get an estimated stress level, see the main factors behind it, and
            explore what-if changes.
          </p>
          <div className="hero-actions">
            <Link to="/questionnaire" className="btn btn-primary">
              Start check-in
            </Link>
            <Link to="/how-it-works" className="btn btn-secondary">
              How it works
            </Link>
          </div>
        </div>

        {/* Simple abstract SVG illustration: gauge + bars (no photos of people) */}
        <div className="hero-svg" aria-hidden="true">
          <svg width="210" height="170" viewBox="0 0 210 170" fill="none">
            <rect x="8" y="8" width="194" height="154" rx="16" fill="#E6F2FB" />
            {/* Gauge arc */}
            <path
              d="M45 92 A48 48 0 0 1 141 92"
              stroke="#C5DCEF"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M45 92 A48 48 0 0 1 118 52"
              stroke="#0070C0"
              strokeWidth="10"
              strokeLinecap="round"
            />
            {/* Needle */}
            <line
              x1="93"
              y1="92"
              x2="120"
              y2="60"
              stroke="#0B3C5D"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <circle cx="93" cy="92" r="5" fill="#0E9F9A" />
            {/* Abstract factor bars below */}
            <rect x="34" y="114" width="84" height="8" rx="4" fill="#0070C0" />
            <rect x="34" y="128" width="122" height="8" rx="4" fill="#0E9F9A" />
            <rect x="34" y="142" width="60" height="8" rx="4" fill="#8FBCE0" />
          </svg>
        </div>
      </section>

      {/* Trust strip */}
      <section className="trust-strip" aria-label="Key facts">
        <div className="trust-item">
          <svg className="trust-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 11L12 14L20 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 12V19A2 2 0 0 1 18 21H5A2 2 0 0 1 3 19V6A2 2 0 0 1 5 4H14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="trust-label">
            Built on our own {surveyCount}-response survey
          </span>
        </div>

        <div className="trust-item">
          <svg className="trust-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="12" width="4" height="8" rx="1" stroke="currentColor" strokeWidth="2" />
            <rect x="10" y="7" width="4" height="13" rx="1" stroke="currentColor" strokeWidth="2" />
            <rect x="17" y="4" width="4" height="16" rx="1" stroke="currentColor" strokeWidth="2" />
          </svg>
          <span className="trust-label">Every result is explained</span>
        </div>

        <div className="trust-item">
          <svg className="trust-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
            <path d="M12 8V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <circle cx="12" cy="16" r="1" fill="currentColor" />
          </svg>
          <span className="trust-label">
            An estimate for awareness, not a medical assessment
          </span>
        </div>
      </section>

      {/* How it works */}
      <section style={{ marginBottom: "24px" }}>
        <h2>How it works</h2>
        <div className="steps-row">
          <div className="step-card">
            <span className="step-number">1</span>
            <h3 style={{ marginBottom: "4px" }}>Answer 27 short questions</h3>
            <p className="text-small text-muted" style={{ marginBottom: 0 }}>
              Grouped into four simple sections covering your profile, work,
              family and finances, and daily habits.
            </p>
          </div>

          <div className="step-card">
            <span className="step-number">2</span>
            <h3 style={{ marginBottom: "4px" }}>Get your estimated stress level</h3>
            <p className="text-small text-muted" style={{ marginBottom: 0 }}>
              See Low, Medium, and High probabilities along with an overall
              stress index from 0 to 100.
            </p>
          </div>

          <div className="step-card">
            <span className="step-number">3</span>
            <h3 style={{ marginBottom: "4px" }}>Explore what-if changes and suggestions</h3>
            <p className="text-small text-muted" style={{ marginBottom: 0 }}>
              Adjust modifiable habits in the simulator to see how the
              model&apos;s estimate responds.
            </p>
          </div>
        </div>
      </section>

      {/* What you get */}
      <section style={{ marginBottom: "24px" }}>
        <h2>What you get</h2>
        <div className="features-grid">
          <div className="feature-card">
            <svg className="feature-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3A9 9 0 1 0 21 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <path d="M12 12L17 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <h3 style={{ marginBottom: "4px" }}>Estimated level with probabilities</h3>
            <p className="text-small text-muted" style={{ marginBottom: 0 }}>
              Clear Low, Medium, or High stress label paired with class
              probabilities and a 0–100 index.
            </p>
          </div>

          <div className="feature-card">
            <svg className="feature-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 6H16M4 12H20M4 18H12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <h3 style={{ marginBottom: "4px" }}>Why: the top factors</h3>
            <p className="text-small text-muted" style={{ marginBottom: 0 }}>
              Per-prediction SHAP explanation showing the top 5 answers pushing
              your estimate higher or lower.
            </p>
          </div>

          <div className="feature-card">
            <svg className="feature-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 17L10 11L14 15L20 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M15 9H20V14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <h3 style={{ marginBottom: "4px" }}>What-if simulator and suggestions</h3>
            <p className="text-small text-muted" style={{ marginBottom: 0 }}>
              Model-based suggestions and an interactive What-If view to test
              small changes to modifiable habits.
            </p>
          </div>
        </div>
      </section>

      {/* About the model */}
      <section className="model-panel" aria-label="About the model">
        <div className="whatif-header">
          <div>
            <h2>About the model</h2>
            <p className="text-small text-muted" style={{ marginBottom: 0 }}>
              Evaluated with repeated stratified 5-fold cross-validation on our
              survey dataset.
            </p>
          </div>
          <Link to="/how-it-works" className="btn btn-secondary">
            Read methodology
          </Link>
        </div>

        {loadingInfo ? (
          <div className="model-stats" aria-busy="true">
            <div className="model-stat">
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line short" style={{ marginBottom: 0 }} />
            </div>
            <div className="model-stat">
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line short" style={{ marginBottom: 0 }} />
            </div>
            <div className="model-stat">
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line short" style={{ marginBottom: 0 }} />
            </div>
            <div className="model-stat">
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line short" style={{ marginBottom: 0 }} />
            </div>
          </div>
        ) : infoFailed || !modelInfo ? (
          <p className="text-small text-muted" style={{ marginTop: "12px", marginBottom: 0 }}>
            Details unavailable right now. Start the backend server or visit the{" "}
            <Link to="/how-it-works">How it works</Link> page for full details.
          </p>
        ) : (
          <>
            <div className="model-stats">
              <div className="model-stat">
                <div className="model-stat-value">{modelInfo.dataset_rows}</div>
                <div className="model-stat-label">Survey responses</div>
              </div>
              <div className="model-stat">
                <div className="model-stat-value" style={{ fontSize: "18px" }}>
                  {modelInfo.chosen_model_name}
                </div>
                <div className="model-stat-label">Chosen model</div>
              </div>
              <div className="model-stat">
                <div className="model-stat-value">
                  {(modelInfo.chosen.cv_accuracy_mean * 100).toFixed(1)}%
                </div>
                <div className="model-stat-label">
                  CV accuracy (vs {(modelInfo.baseline.cv_accuracy_mean * 100).toFixed(1)}% baseline)
                </div>
              </div>
              <div className="model-stat">
                <div className="model-stat-value">
                  {modelInfo.chosen.cv_macro_f1_mean.toFixed(3)}
                </div>
                <div className="model-stat-label">
                  CV macro-F1 (vs {modelInfo.baseline.cv_macro_f1_mean.toFixed(3)} baseline)
                </div>
              </div>
            </div>
            <p className="text-small text-muted" style={{ marginTop: "12px", marginBottom: 0 }}>
              Limitation: trained on a small {modelInfo.dataset_rows}-response
              self-reported survey, so estimates are indicative rather than
              exact.
            </p>
          </>
        )}
      </section>

      {/* Final CTA band */}
      <section className="cta-band">
        <h2>Ready to check in?</h2>
        <p>
          It takes a couple of minutes and does not collect any name or email
          address.
        </p>
        <Link to="/questionnaire" className="btn btn-white">
          Start check-in
        </Link>
      </section>
    </div>
  );
}
