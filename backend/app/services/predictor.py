"""
backend/app/services/predictor.py
==================================
Load the trained pipeline ONCE at startup (via FastAPI lifespan) and expose a
predict() function that every route handler calls.

Reuses ml/src/explain.py's explain_one() function so there is NO duplicated
prediction or SHAP logic here.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, Dict

# -- Resolve project root so both shared/ and ml/ are importable ------------
PROJECT_ROOT = Path(__file__).resolve().parents[3]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

DISCLAIMER = (
    "This tool estimates a workplace stress level from self-reported lifestyle "
    "and work factors for educational purposes. It is not a medical or clinical "
    "assessment. If you are struggling, please speak to a qualified professional."
)

# Module-level variable; set once by load_pipeline() during lifespan startup.
_pipeline_loaded: bool = False


def load_pipeline() -> None:
    """
    Load the trained pipeline and build the SHAP TreeExplainer at startup.

    Calls the internal _load_resources() helper (which is wrapped in @lru_cache)
    so the pipeline and explainer are built once and cached.  Per-request calls
    to explain_one() are then fast (< 1 s).
    """
    global _pipeline_loaded
    # _load_resources() is @lru_cache – importing and calling it once is enough
    # to populate the cache for all future explain_one() calls.
    from ml.src.explain import _load_resources

    _load_resources()  # warms lru_cache without running full SHAP on a sample
    _pipeline_loaded = True


def predict(answers: Dict[str, Any]) -> Dict[str, Any]:
    """
    Run explain_one (which handles prediction + SHAP) and augment the result
    with the Phase-4 response fields (recommendations, disclaimer).
    """
    if not _pipeline_loaded:
        # Safety net: should not happen if lifespan ran correctly.
        load_pipeline()

    from ml.src.explain import explain_one

    result = explain_one(answers)
    result["recommendations"] = []
    result["disclaimer"] = DISCLAIMER
    return result
