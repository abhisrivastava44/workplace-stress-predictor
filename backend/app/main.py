"""
backend/app/main.py
====================
FastAPI application for the Workplace Stress Predictor.

Run from the project root with:
    .\\venv\\Scripts\\python -m uvicorn backend.app.main:app --reload

Endpoints
---------
GET  /health   -> {"status": "ok"}
GET  /meta     -> feature metadata + target classes + disclaimer
POST /predict  -> prediction, probabilities, stress_index, top_factors,
                  recommendations (empty in Phase 4), disclaimer
"""

from __future__ import annotations

import json
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

# -- Project root on sys.path so shared/ and ml/ are importable ------------
PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from shared.features import FEATURE_SECTION, FEATURES, TARGET  # noqa: E402

from backend.app.schemas import (  # noqa: E402
    FeatureMeta,
    MetaResponse,
    PredictRequest,
    PredictResponse,
    WhatIfRequest,
    WhatIfResponse,
)
from backend.app.services.predictor import DISCLAIMER, load_pipeline, predict  # noqa: E402
from backend.app.services.whatif import (  # noqa: E402
    WhatIfForbiddenError,
    WhatIfValueError,
    run_whatif,
)


# ---------------------------------------------------------------------------
# Lifespan: load pipeline + warm SHAP cache before first request
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    load_pipeline()
    yield


# ---------------------------------------------------------------------------
# App instance
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Workplace Stress Predictor API",
    description=(
        "Predicts workplace stress level (Low / Medium / High) from 27 "
        "self-reported lifestyle and work factors and explains the top 5 "
        "contributing features using SHAP."
    ),
    version="0.4.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------

_origins_raw = os.environ.get(
    "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
)
_origins: List[str] = [o.strip() for o in _origins_raw.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/health", summary="Health check")
def health():
    return {"status": "ok"}


@app.get("/meta", response_model=MetaResponse, summary="Feature metadata")
def meta():
    """
    Returns the full feature catalogue so the frontend can build its form
    without hardcoding any category lists.
    """
    features_out = [
        FeatureMeta(
            name=f["name"],
            display_label=f["display_label"],
            question_text=f["question_text"],
            options=f["categories"],
            modifiable=f["modifiable"],
            section=FEATURE_SECTION.get(f["name"], "Other"),
        )
        for f in FEATURES
    ]
    return MetaResponse(
        features=features_out,
        target_classes=TARGET["categories"],
        disclaimer=DISCLAIMER,
    )


@app.post("/predict", response_model=PredictResponse, summary="Predict stress level")
def predict_endpoint(request: PredictRequest):
    """
    Accepts all 27 feature answers as strings (Pydantic validates each against
    the allowed category list and returns 422 on any violation), then returns
    the predicted stress level, per-class probabilities, a stress_index (0-100),
    top 5 SHAP factors with directions, and a disclaimer.
    """
    answers = request.model_dump()
    try:
        result = predict(answers)
    except ValueError as exc:
        # explain_one raises ValueError for invalid inputs (belt + suspenders
        # after Pydantic already validated); surface as 422.
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return result


@app.post("/whatif", response_model=WhatIfResponse, summary="Simulate What-If changes")
def whatif_endpoint(request: WhatIfRequest):
    """
    Compares baseline answers against proposed changes to modifiable fields.
    Returns 400 if any changed field is unknown or non-modifiable, and 422
    if any value is invalid.
    """
    base = request.base.model_dump()
    try:
        return run_whatif(base, request.changes)
    except WhatIfForbiddenError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except WhatIfValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


INSIGHTS_PATH = PROJECT_ROOT / "artifacts" / "insights.json"


@app.get("/insights", summary="Career-level insights")
def insights():
    """
    Returns precomputed aggregate career-level insights from artifacts/insights.json.
    """
    if not INSIGHTS_PATH.exists():
        raise HTTPException(
            status_code=404,
            detail="Insights data not found. Run ml/src/analysis_by_level.py to generate artifacts/insights.json.",
        )
    with open(INSIGHTS_PATH, encoding="utf-8") as f:
        return json.load(f)
