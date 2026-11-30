"""
backend/tests/test_api.py
==========================
pytest suite for the FastAPI backend (Phase 4).

Run from the project root with:
    .\\venv\\Scripts\\python -m pytest backend\\tests\\test_api.py -v
"""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

# -- Make project root importable so backend.app.main can import shared/ ----
PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from fastapi.testclient import TestClient  # noqa: E402

from backend.app.main import app  # noqa: E402

# ---------------------------------------------------------------------------
# Session-scoped client so the lifespan (pipeline + SHAP warmup) runs once
# ---------------------------------------------------------------------------

@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c

# ---------------------------------------------------------------------------
# A representative valid row (row 0 from data/processed/clean.csv)
# ---------------------------------------------------------------------------

VALID_ROW = {
    "age_group": "22-28",
    "job_level": "Junior Level",
    "gender": "Male",
    "marital_status": "Single",
    "num_children": "0",
    "num_dependents": "0",
    "working_hours": "8-9",
    "overtime_frequency": "Rarely",
    "workload_level": "Moderate",
    "job_satisfaction": "Satisfied",
    "career_growth_pressure": "Low",
    "job_security_concern": "Low",
    "after_hours_communication": "Rarely",
    "thinks_about_work_outside": "Rarely",
    "childcare_responsibility": "None",
    "elderly_care_responsibility": "None",
    "family_responsibility_pressure": "Low",
    "financial_pressure": "Low",
    "relationship_pressure": "Low",
    "social_pressure": "Low",
    "sleep_duration": "7-8 hours",
    "sleep_quality": "Good",
    "exercise_frequency": "3-4 days/week",
    "screen_time": "1-3 hours",
    "leisure_time": "2-3 hours/day",
    "commute_time": "30-60 minutes",
    "work_life_balance": "Good",
}


# ===========================================================================
# /health
# ===========================================================================

def test_health(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


# ===========================================================================
# /meta
# ===========================================================================

def test_meta_feature_count(client):
    resp = client.get("/meta")
    assert resp.status_code == 200
    data = resp.json()
    assert "features" in data
    assert len(data["features"]) == 27


def test_meta_each_has_options(client):
    resp = client.get("/meta")
    assert resp.status_code == 200
    for feat in resp.json()["features"]:
        assert isinstance(feat["options"], list)
        assert len(feat["options"]) > 0, f"No options for {feat['name']}"


def test_meta_has_target_classes(client):
    resp = client.get("/meta")
    assert resp.status_code == 200
    data = resp.json()
    assert set(data["target_classes"]) == {"Low", "Medium", "High"}


def test_meta_has_disclaimer(client):
    resp = client.get("/meta")
    assert resp.status_code == 200
    data = resp.json()
    assert "disclaimer" in data
    assert len(data["disclaimer"]) > 20


# ===========================================================================
# /predict – valid input
# ===========================================================================

def test_predict_valid_status(client):
    resp = client.post("/predict", json=VALID_ROW)
    assert resp.status_code == 200


def test_predict_valid_keys(client):
    resp = client.post("/predict", json=VALID_ROW)
    data = resp.json()
    for key in ("predicted_level", "probabilities", "stress_index", "top_factors",
                "recommendations", "disclaimer"):
        assert key in data, f"Missing key: {key}"


def test_predict_top_factors_count(client):
    """top_factors must have exactly 5 items."""
    resp = client.post("/predict", json=VALID_ROW)
    assert resp.status_code == 200
    assert len(resp.json()["top_factors"]) == 5


def test_predict_directions_valid(client):
    """Every direction must be exactly 'increases' or 'reduces'."""
    resp = client.post("/predict", json=VALID_ROW)
    assert resp.status_code == 200
    for factor in resp.json()["top_factors"]:
        assert factor["direction"] in ("increases", "reduces"), (
            f"Unexpected direction: {factor['direction']}"
        )


def test_predict_probabilities_sum(client):
    resp = client.post("/predict", json=VALID_ROW)
    probs = resp.json()["probabilities"]
    assert abs(sum(probs.values()) - 1.0) < 1e-6


def test_predict_stress_index_range(client):
    resp = client.post("/predict", json=VALID_ROW)
    si = resp.json()["stress_index"]
    assert 0.0 <= si <= 100.0


# ===========================================================================
# /predict – invalid / missing / extra fields → 422
# ===========================================================================

def test_predict_invalid_value(client):
    """An out-of-range value must return 422."""
    bad = {**VALID_ROW, "sleep_duration": "20 hours"}
    resp = client.post("/predict", json=bad)
    assert resp.status_code == 422


def test_predict_missing_field(client):
    """A payload missing one field must return 422."""
    bad = {k: v for k, v in VALID_ROW.items() if k != "work_life_balance"}
    resp = client.post("/predict", json=bad)
    assert resp.status_code == 422


def test_predict_unknown_field(client):
    """Extra unknown fields must return 422 (extra='forbid')."""
    bad = {**VALID_ROW, "unknown_field": "surprise"}
    resp = client.post("/predict", json=bad)
    assert resp.status_code == 422


# ===========================================================================
# /insights
# ===========================================================================

def test_insights_endpoint(client):
    resp = client.get("/insights")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_n"] == 68
    assert len(data["levels"]) == 3
    assert "statistical_tests" in data
    assert "top_drivers_by_level" in data
    assert "caveats" in data


# ===========================================================================
# /model-info
# ===========================================================================

def test_model_info_status(client):
    resp = client.get("/model-info")
    assert resp.status_code == 200


def test_model_info_dataset_rows(client):
    resp = client.get("/model-info")
    data = resp.json()
    assert data["dataset_rows"] == 68
    assert sum(data["class_counts"].values()) == 68
    assert set(data["class_counts"].keys()) == {"Low", "Medium", "High"}


def test_model_info_chosen_model(client):
    resp = client.get("/model-info")
    data = resp.json()
    assert "Random Forest" in data["chosen_model_name"]
    assert data["chosen"]["cv_macro_f1_mean"] > 0.5


def test_model_info_baseline(client):
    resp = client.get("/model-info")
    data = resp.json()
    assert "baseline" in data
    assert data["baseline"]["cv_accuracy_std"] is not None
    assert data["baseline"]["cv_macro_f1_std"] is not None
    assert data["baseline"]["cv_macro_f1_mean"] < data["chosen"]["cv_macro_f1_mean"]


def test_model_info_permutation_test(client):
    resp = client.get("/model-info")
    data = resp.json()
    perm = data["permutation_test"]
    assert perm["p_value"] < 0.05
    assert perm["n_permutations"] > 0
