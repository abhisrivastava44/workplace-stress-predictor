import { Link } from "react-router-dom";

export default function Layout({ children }) {
  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand-link">
            <span className="brand-dot" aria-hidden="true" />
            Workplace Stress Check-In
          </Link>
        </div>
      </header>
      <main className="main-container">{children}</main>
    </div>
  );
}
