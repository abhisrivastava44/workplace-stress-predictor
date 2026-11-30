import { useEffect } from "react";
import { Link } from "react-router-dom";

export default function NotFound() {
  useEffect(() => {
    document.title = "Page Not Found | ManoVeda";
  }, []);

  return (
    <section className="card not-found">
      <div className="not-found-code" aria-hidden="true">
        404
      </div>
      <h1>Page not found</h1>
      <p className="text-muted" style={{ maxWidth: "460px", margin: "0 auto 24px" }}>
        The page you are looking for does not exist or may have moved. You can
        return to the home page or start a workplace stress check-in.
      </p>
      <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
        <Link to="/" className="btn btn-primary">
          Back to Home
        </Link>
        <Link to="/questionnaire" className="btn btn-secondary">
          Start check-in
        </Link>
      </div>
    </section>
  );
}
