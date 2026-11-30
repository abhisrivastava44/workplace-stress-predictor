import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { fetchMeta } from "../api";
import Footer, { FALLBACK_DISCLAIMER } from "./Footer";
import Navbar from "./Navbar";

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const [disclaimer, setDisclaimer] = useState(FALLBACK_DISCLAIMER);

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Fetch disclaimer from /meta silently; keep fallback if backend is unreachable
  useEffect(() => {
    let cancelled = false;
    fetchMeta()
      .then((data) => {
        if (!cancelled && data?.disclaimer) {
          setDisclaimer(data.disclaimer);
        }
      })
      .catch(() => {
        // Backend may be offline or waking up; static fallback remains active.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className="main-container page-content">
        {children}
      </main>
      <Footer disclaimer={disclaimer} />
    </div>
  );
}
