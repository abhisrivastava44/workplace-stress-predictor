import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchModelInfo } from "../api";
import { FALLBACK_DISCLAIMER } from "../components/Footer";

export default function HowItWorks() {
  const [modelInfo, setModelInfo] = useState(null);

  useEffect(() => {
    document.title = "How It Works | ManoVeda";
    let cancelled = false;
    fetchModelInfo()
      .then((data) => {
        if (!cancelled) setModelInfo(data);
      })
      .catch(() => {
        // Fallback numbers are handled inline below.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const nRows = modelInfo?.dataset_rows ?? 68;
  const modelName = modelInfo?.chosen_model_name ?? "Random Forest";
  const accPct = modelInfo?.chosen?.cv_accuracy_mean != null
    ? `${(modelInfo.chosen.cv_accuracy_mean * 100).toFixed(1)}% (± ${(modelInfo.chosen.cv_accuracy_std * 100).toFixed(1)}%)`
    : "71.7% (± 10.3%)";
  const f1Str = modelInfo?.chosen?.cv_macro_f1_mean != null
    ? `${modelInfo.chosen.cv_macro_f1_mean.toFixed(3)} (± ${modelInfo.chosen.cv_macro_f1_std.toFixed(3)})`
    : "0.691 (± 0.112)";
  const baseAccPct = modelInfo?.baseline?.cv_accuracy_mean != null
    ? `${(modelInfo.baseline.cv_accuracy_mean * 100).toFixed(1)}%`
    : "44.2%";
  const baseF1Str = modelInfo?.baseline?.cv_macro_f1_mean != null
    ? modelInfo.baseline.cv_macro_f1_mean.toFixed(3)
    : "0.204";
  const permP = modelInfo?.permutation_test?.p_value != null
    ? modelInfo.permutation_test.p_value
    : 0.0099;

  return (
    <div>
      <section className="card">
        <h1>How ManoVeda works</h1>
        <p className="text-muted" style={{ marginBottom: 0 }}>
          A plain-English overview of the survey, the machine learning model,
          how explanations and What-If simulations work, and the study&apos;s
          limitations.
        </p>
      </section>

      <section className="card how-section">
        <h2>1. The survey</h2>
        <p>
          The questionnaire consists of 27 single-choice questions organized into
          four groups:
        </p>
        <ul className="suggestion-list">
          <li><strong>About you:</strong> age group, gender, marital status, education, job level, experience, and salary range.</li>
          <li><strong>Work:</strong> work hours, commute time, overtime frequency, deadlines, workload level, job satisfaction, role clarity, manager support, job security, after-hours communication, and work-life balance.</li>
          <li><strong>Family and money:</strong> family responsibilities, dependents, and financial pressure.</li>
          <li><strong>Lifestyle:</strong> sleep duration, sleep quality, physical exercise, screen time, social support, and caffeine intake.</li>
        </ul>
      </section>

      <section className="card how-section">
        <h2>2. The model and how it was evaluated</h2>
        <p>
          Because the collected dataset is small ({nRows} responses), relying on a
          single train/test split can be misleading. Instead, models were
          evaluated using <strong>repeated stratified 5-fold cross-validation</strong>{" "}
          (5 folds × 10 repeats = 50 splits) with inner hyperparameter tuning.
        </p>
        <p>
          We compared Logistic Regression, {modelName}, and XGBoost against a
          majority-class guessing baseline. <strong>{modelName}</strong> achieved
          the highest cross-validated macro-F1:
        </p>
        <ul className="suggestion-list">
          <li><strong>{modelName}:</strong> {accPct} accuracy, {f1Str} macro-F1.</li>
          <li><strong>Majority-class baseline:</strong> {baseAccPct} accuracy, {baseF1Str} macro-F1.</li>
          <li><strong>Permutation test:</strong> p = {permP}, confirming the model learned real patterns rather than random noise.</li>
        </ul>
      </section>

      <section className="card how-section">
        <h2>3. Explanations (SHAP in plain words)</h2>
        <p style={{ marginBottom: 0 }}>
          For each prediction, we use SHAP (TreeExplainer) to measure how much
          each of your 27 answers pushed the model&apos;s estimate toward{" "}
          <strong>High</strong> stress or toward <strong>Low</strong> stress.
          One-hot encoded options are summed back to the original question so
          you see the top 5 everyday factors behind your result.
        </p>
      </section>

      <section className="card how-section">
        <h2>4. What-If simulator and suggestions</h2>
        <p style={{ marginBottom: 0 }}>
          Only modifiable habits (such as sleep, exercise, screen time, and
          overtime) can be adjusted in the What-If simulator. Both the automated
          suggestions and the What-If comparison show{" "}
          <strong>what the model predicts for changed inputs</strong> — they are
          model estimates based on survey associations, not guarantees that
          changing a habit will cause lower stress.
        </p>
      </section>

      <section className="card how-section">
        <h2>5. Limitations</h2>
        <ul className="suggestion-list" style={{ marginBottom: 0 }}>
          <li>
            <strong>Small sample size:</strong> {nRows} responses total, with only
            11 responses in the Low-stress group, so Low-stress estimates are less
            certain than Medium or High.
          </li>
          <li>
            <strong>Self-reported data:</strong> both the 27 answers and the
            overall stress label come from the same respondent, so perception bias
            is present.
          </li>
          <li>
            <strong>Convenience sample:</strong> responses skew young (22–28) and
            male, so results may not generalize to every workplace or demographic.
          </li>
          <li>
            <strong>Association, not causation:</strong> What-If changes reflect
            patterns in the survey data, not causal proof.
          </li>
        </ul>
      </section>

      <section className="card how-section">
        <h2>6. Disclaimer</h2>
        <p style={{ marginBottom: 0 }}>{FALLBACK_DISCLAIMER}</p>
      </section>

      <section className="card how-section">
        <h2>7. Frequently asked questions</h2>

        <details className="faq-item">
          <summary>Are my answers saved or shared?</summary>
          <div className="faq-body">
            No. Answers are sent to the API only to compute your estimate and
            are kept only in your browser&apos;s temporary session storage so
            you can use the What-If simulator.
          </div>
        </details>

        <details className="faq-item">
          <summary>Why is the stress index a number from 0 to 100?</summary>
          <div className="faq-body">
            The stress index combines the model&apos;s class probabilities into a
            single summary score: 100 × (0.5 × P(Medium) + 1.0 × P(High)). That
            makes it easier to see small shifts in the What-If simulator even
            when the overall label stays the same.
          </div>
        </details>

        <details className="faq-item">
          <summary>Why can&apos;t I change age or job level in What-If?</summary>
          <div className="faq-body">
            The What-If simulator only unlocks modifiable lifestyle and work
            habit factors so you can explore realistic day-to-day adjustments.
          </div>
        </details>
      </section>

      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <Link to="/questionnaire" className="btn btn-primary">
          Start check-in
        </Link>
        <Link to="/insights" className="btn btn-secondary">
          View career-level insights
        </Link>
      </div>
    </div>
  );
}
