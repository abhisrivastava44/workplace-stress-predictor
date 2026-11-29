"""
backend/tests/test_whatif.py
=============================
pytest suite for Phase 6 (/whatif, recommendations, and /predict latency).

Run from the project root with:
    .\\venv\\Scripts\\python -m pytest backend\\tests -v
"""

from __future__ import annotations

import sys
import time
from pathlib import Path

import pandas as pd
import pytest

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from fastapi.testclient import TestClient  # noqa: E402

from backend.app.main import app  # noqa: E402
from shared.features import FEATURE_NAMES, MODIFIABLE_FEATURES  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="session")
def high_stress_base():
    df = pd.read_csv(PROJECT_ROOT / "data" / "processed" / "clean.csv", keep_default_na=False)
    row = df[df["stress_level"] == "High"].iloc[0]
    answers = {f: row[f] for f in FEATURE_NAMES}
    answers["sleep_duration"] = "Less than 5 hours"
    return answers


def test_whatif_sleep_improvement_negative_delta(client, high_stress_base):
    """Changing sleep_duration from 'Less than 5 hours' to '7-8 hours' lowers stress_index."""
    resp = client.post(
        "/whatif",
        json={"base": high_stress_base, "changes": {"sleep_duration": "7-8 hours"}},
    )
    assert resp.status_code == 200
    data = resp.json()

    assert data["delta_stress_index"] < 0
    assert data["scenario"]["stress_index"] < data["baseline"]["stress_index"]
    assert len(data["changed_fields"]) == 1
    assert data["changed_fields"][0]["field"] == "sleep_duration"
    assert data["changed_fields"][0]["from"] == "Less than 5 hours"
    assert data["changed_fields"][0]["to"] == "7-8 hours"
    assert "not guarantee" in data["note"].lower()


def test_whatif_non_modifiable_returns_400(client, high_stress_base):
    resp = client.post(
        "/whatif",
        json={"base": high_stress_base, "changes": {"job_level": "Senior Level"}},
    )
    assert resp.status_code == 400
    assert "non-modifiable" in resp.json()["detail"].lower()


def test_whatif_unknown_field_returns_400(client, high_stress_base):
    resp = client.post(
        "/whatif",
        json={"base": high_stress_base, "changes": {"not_a_feature": "anything"}},
    )
    assert resp.status_code == 400
    assert "unknown" in resp.json()["detail"].lower()


def test_whatif_invalid_value_returns_422(client, high_stress_base):
    resp = client.post(
        "/whatif",
        json={"base": high_stress_base, "changes": {"sleep_duration": "20 hours"}},
    )
    assert resp.status_code == 422


def test_whatif_invalid_base_returns_422(client, high_stress_base):
    bad_base = {**high_stress_base, "sleep_quality": "Amazing"}
    resp = client.post(
        "/whatif",
        json={"base": bad_base, "changes": {"sleep_duration": "7-8 hours"}},
    )
    assert resp.status_code == 422


def test_predict_recommendations_shape_and_latency(client, high_stress_base):
    """
    /predict returns <= 3 recommendations on modifiable features only,
    still returns exactly 5 top_factors, and completes in under 2 seconds.
    """
    t0 = time.perf_counter()
    resp = client.post("/predict", json=high_stress_base)
    elapsed = time.perf_counter() - t0

    assert resp.status_code == 200
    assert elapsed < 2.0, f"/predict took {elapsed:.2f}s (expected < 2.0s)"

    data = resp.json()
    assert len(data["top_factors"]) == 5

    recs = data["recommendations"]
    assert isinstance(recs, list)
    assert len(recs) <= 3

    modifiable_set = set(MODIFIABLE_FEATURES)
    for rec in recs:
        assert rec["feature"] in modifiable_set
        assert rec["estimated_stress_index_drop"] >= 3.0
        for key in ("feature", "label", "current_value", "suggested_value", "estimated_stress_index_drop", "tip"):
            assert key in rec
