"""
backend/app/services/predictor.py
==================================
Load the trained pipeline ONCE at startup (via FastAPI lifespan) and expose
predict() and predict_batch() functions that route handlers and services call.

Reuses ml/src/explain.py for single-row SHAP explanations and shares its cached
pipeline for fast batch probability + stress_index inference.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, Dict, List

import numpy as np
import pandas as pd

# -- Resolve project root so both shared/ and ml/ are importable ------------
PROJECT_ROOT = Path(__file__).resolve().parents[3]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from shared.features import FEATURE_NAMES  # noqa: E402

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
    to explain_one() and predict_batch() are then fast.
    """
    global _pipeline_loaded
    from ml.src.explain import _load_resources

    _load_resources()
    _pipeline_loaded = True


def predict_batch(answers_list: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Fast batch prediction (no SHAP) for a list of 27-feature answer dicts.
    Runs ONE call to pipeline.predict_proba() and returns predicted_level,
    probabilities, and stress_index for each row.
    """
    if not answers_list:
        return []

    if not _pipeline_loaded:
        load_pipeline()

    from ml.src.explain import _load_resources

    pipeline, _, _, classes = _load_resources()
    df = pd.DataFrame(answers_list)[FEATURE_NAMES]
    probs_matrix = pipeline.predict_proba(df)

    results: List[Dict[str, Any]] = []
    for probs in probs_matrix:
        pred_idx = int(np.argmax(probs))
        predicted_level = classes[pred_idx]
        prob_dict = {cls: round(float(p), 4) for cls, p in zip(classes, probs)}
        stress_index = round(
            100.0 * (0.5 * float(probs[1]) + 1.0 * float(probs[2])), 2
        )
        results.append(
            {
                "predicted_level": predicted_level,
                "probabilities": prob_dict,
                "stress_index": stress_index,
            }
        )
    return results


def predict(answers: Dict[str, Any]) -> Dict[str, Any]:
    """
    Run explain_one (prediction + SHAP top 5 factors), attach model-driven
    recommendations from recommender.py, and include the disclaimer.
    """
    if not _pipeline_loaded:
        load_pipeline()

    from ml.src.explain import explain_one
    from backend.app.services.recommender import generate_recommendations

    result = explain_one(answers)
    result["recommendations"] = generate_recommendations(
        answers, base_stress_index=result["stress_index"]
    )
    result["disclaimer"] = DISCLAIMER
    return result
