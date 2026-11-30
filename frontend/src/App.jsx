import { Suspense, lazy } from "react";
import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { LoadingCard } from "./components/StatusViews";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Home from "./pages/Home";
import HowItWorks from "./pages/HowItWorks";
import NotFound from "./pages/NotFound";
import Questionnaire from "./pages/Questionnaire";
import Result from "./pages/Result";
import WhatIf from "./pages/WhatIf";

const Insights = lazy(() => import("./pages/Insights"));

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/questionnaire" element={<Questionnaire />} />
        <Route path="/result" element={<Result />} />
        <Route path="/whatif" element={<WhatIf />} />
        <Route
          path="/insights"
          element={
            <Suspense fallback={<LoadingCard message="Loading insights..." />}>
              <Insights />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}
