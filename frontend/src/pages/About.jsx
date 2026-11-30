import { useEffect } from "react";
import { Link } from "react-router-dom";
import { TEAM } from "../config/team";

const TECH_STACK = [
  "Python",
  "scikit-learn",
  "XGBoost",
  "SHAP",
  "FastAPI",
  "Pydantic v2",
  "React",
  "Vite",
  "Recharts",
];

export default function About() {
  useEffect(() => {
    document.title = "About | ManoVeda";
  }, []);

  return (
    <div>
      <section className="card">
        <h1>About ManoVeda</h1>
        <p className="text-muted" style={{ marginBottom: 0 }}>
          Explainable and Personalized Workplace Stress Prediction System for
          office-going adults (ages 22–40), built as a B.Tech Information
          Technology final year project.
        </p>
      </section>

      <section className="card">
        <h2>Project objectives</h2>
        <ul className="suggestion-list" style={{ marginBottom: 0 }}>
          <li>
            Collect and analyze an original workplace stress survey covering
            workplace, family, financial, and lifestyle factors together.
          </li>
          <li>
            Train and compare machine learning models using repeated stratified
            cross-validation, choosing the best model by macro-F1.
          </li>
          <li>
            Explain every individual estimate with ranked SHAP contributing
            factors rather than showing an opaque label.
          </li>
          <li>
            Provide an interactive What-If simulator and model-driven
            suggestions on top of modifiable habits.
          </li>
          <li>
            Examine how stress distributions and top drivers compare across
            Junior, Mid-Manager, and Senior career levels.
          </li>
        </ul>
      </section>

      <section className="card">
        <h2>Team</h2>
        <div className="team-grid">
          {TEAM.map((member) => (
            <div key={member} className="team-card">
              {member}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Tech stack</h2>
        <div className="tech-tags">
          {TECH_STACK.map((tech) => (
            <span key={tech} className="tech-tag">
              {tech}
            </span>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Data ethics</h2>
        <div className="ethics-box">
          The survey was collected through a Google Form that did not ask for
          names or email addresses, as part of a final year academic project.
        </div>
      </section>

      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
        <Link to="/questionnaire" className="btn btn-primary">
          Start check-in
        </Link>
        <Link to="/contact" className="btn btn-secondary">
          Contact
        </Link>
      </div>
    </div>
  );
}
