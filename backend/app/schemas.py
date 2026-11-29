"""
backend/app/schemas.py
======================
Pydantic v2 request and response models.

PredictRequest is built dynamically from shared/features.py so category lists
are NEVER retyped here.  Adding or renaming a category in features.py
automatically updates the schema.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Dict, List, Literal

from pydantic import ConfigDict, create_model

# -- Make sure the project root is importable from anywhere ----------------
PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from shared.features import FEATURE_SECTION, FEATURES, TARGET  # noqa: E402

# ---------------------------------------------------------------------------
# PredictRequest – one Literal field per feature, 422 on bad/missing/extra
# ---------------------------------------------------------------------------

_request_fields: Dict = {}
for _feat in FEATURES:
    _cats = tuple(_feat["categories"])
    # Literal[("a","b")] does not work – must be Literal["a","b"].
    # We build it at runtime with __args__ trick via typing.get_args, but the
    # simplest cross-version approach is to use a type alias stored in a var.
    _lit = Literal[_cats]  # type: ignore[valid-type]
    _request_fields[_feat["name"]] = (_lit, ...)  # ... = required

PredictRequest = create_model(
    "PredictRequest",
    __config__=ConfigDict(extra="forbid"),  # type: ignore[call-arg]
    **_request_fields,
)
PredictRequest.__doc__ = "All 27 survey answers, each validated against the allowed category list."


# ---------------------------------------------------------------------------
# Response models
# ---------------------------------------------------------------------------

from pydantic import BaseModel  # noqa: E402  (after sys.path set)


class FactorItem(BaseModel):
    """One entry in the top_factors list."""

    feature: str
    label: str
    value: str
    impact: float
    direction: Literal["increases", "reduces"]


class PredictResponse(BaseModel):
    predicted_level: str
    probabilities: Dict[str, float]
    stress_index: float
    top_factors: List[FactorItem]
    recommendations: List  # empty list in Phase 4; filled in Phase 6
    disclaimer: str


class FeatureMeta(BaseModel):
    name: str
    display_label: str
    question_text: str
    options: List[str]
    modifiable: bool
    section: str


class MetaResponse(BaseModel):
    features: List[FeatureMeta]
    target_classes: List[str]
    disclaimer: str
