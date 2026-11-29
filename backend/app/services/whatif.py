"""
backend/app/services/whatif.py
==============================
What-If scenario simulation (Phase 6).

Allows changing only modifiable features defined in shared/features.py and
compares baseline vs scenario in a single batch prediction call.
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, Dict, List

PROJECT_ROOT = Path(__file__).resolve().parents[3]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from shared.features import ALLOWED_VALUES, FEATURE_MAP, MODIFIABLE_FEATURES  # noqa: E402

WHATIF_NOTE = (
    "What-If shows how the model's estimate changes; "
    "it does not guarantee real-world results."
)


class WhatIfForbiddenError(Exception):
    """Raised when a What-If request tries to modify an unknown or non-modifiable field (HTTP 400)."""


class WhatIfValueError(Exception):
    """Raised when a What-If change supplies an invalid category value (HTTP 422)."""


def run_whatif(base: Dict[str, Any], changes: Dict[str, Any]) -> Dict[str, Any]:
    """
    Validate requested changes, run baseline + scenario in one batch call,
    and return the before/after comparison.
    """
    if not isinstance(changes, dict):
        raise WhatIfValueError("'changes' must be an object mapping field names to values.")

    modifiable_set = set(MODIFIABLE_FEATURES)
    unknown = sorted(k for k in changes if k not in FEATURE_MAP)
    if unknown:
        raise WhatIfForbiddenError(f"Unknown field(s) in changes: {unknown}")

    non_modifiable = sorted(k for k in changes if k not in modifiable_set)
    if non_modifiable:
        raise WhatIfForbiddenError(
            f"Non-modifiable field(s) cannot be changed in What-If: {non_modifiable}"
        )

    cleaned_changes: Dict[str, str] = {}
    for field, raw_val in changes.items():
        if not isinstance(raw_val, str):
            raise WhatIfValueError(
                f"Invalid type for '{field}': expected string, got {type(raw_val).__name__}"
            )
        norm_val = raw_val.replace("\u2013", "-").strip()
        allowed = ALLOWED_VALUES[field]
        if norm_val not in allowed:
            raise WhatIfValueError(
                f"Invalid value '{raw_val}' for '{field}'. Allowed values: {allowed}"
            )
        cleaned_changes[field] = norm_val

    scenario = {**base, **cleaned_changes}

    from backend.app.services.predictor import predict_batch

    baseline_summary, scenario_summary = predict_batch([base, scenario])
    delta = round(scenario_summary["stress_index"] - baseline_summary["stress_index"], 2)

    changed_fields: List[Dict[str, str]] = [
        {
            "field": field,
            "label": FEATURE_MAP[field]["display_label"],
            "from": str(base[field]),
            "to": new_val,
        }
        for field, new_val in cleaned_changes.items()
        if str(base[field]) != new_val
    ]

    return {
        "baseline": baseline_summary,
        "scenario": scenario_summary,
        "delta_stress_index": delta,
        "changed_fields": changed_fields,
        "note": WHATIF_NOTE,
    }
