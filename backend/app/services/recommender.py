"""
backend/app/services/recommender.py
====================================
Model-driven lifestyle & work-habit recommendations (Phase 6).

For every modifiable feature in shared/features.py, evaluates alternative
answers within +/- 2 steps of the user's current answer in a single batch
prediction call, and surfaces up to 3 features with the largest estimated drop
in stress_index (at least 3.0 index points).
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any, Dict, List

PROJECT_ROOT = Path(__file__).resolve().parents[3]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from shared.features import ALLOWED_VALUES, FEATURE_MAP, MODIFIABLE_FEATURES  # noqa: E402

# One plain, general-lifestyle sentence per modifiable feature (no medical advice).
TIPS: Dict[str, str] = {
    "working_hours": "Try setting a clear stop time at the end of the workday when your schedule allows.",
    "overtime_frequency": "Where possible, flag capacity early so overtime stays an exception rather than a routine.",
    "workload_level": "Breaking large tasks into smaller priorities with your team can make daily workload feel more manageable.",
    "after_hours_communication": "Muting work notifications outside office hours can give your mind space to recharge.",
    "thinks_about_work_outside": "A short end-of-day wind-down routine, like writing tomorrow's to-do list, can help you switch off.",
    "sleep_duration": "Aiming for a consistent bedtime and 7 to 8 hours of rest can support steadier energy.",
    "sleep_quality": "Keeping your bedroom cool, dark, and screen-free before bed may help improve sleep quality.",
    "exercise_frequency": "Adding even a brisk 20-minute walk a few days a week can help release built-up tension.",
    "screen_time": "Swapping some evening non-work screen time for offline rest can help your eyes and mind unwind.",
    "leisure_time": "Protecting a short block of daily time for something you enjoy can create a helpful buffer.",
    "commute_time": "If hybrid days or off-peak travel are an option, trimming commute time can free up recovery hours.",
    "work_life_balance": "Scheduling small personal breaks or boundaries during the week can improve your work-life balance.",
}

MIN_DROP_POINTS = 3.0
MAX_RECOMMENDATIONS = 3
STEP_WINDOW = 2


def generate_recommendations(
    answers: Dict[str, Any],
    base_stress_index: float | None = None,
) -> List[Dict[str, Any]]:
    """
    Generate up to 3 model-estimated recommendations for modifiable features.

    Evaluates all candidate values within +/- 2 steps of each modifiable
    feature's current answer in ONE batch call to predict_batch().
    """
    from backend.app.services.predictor import predict_batch

    candidates: List[Dict[str, Any]] = []
    candidate_meta: List[tuple[str, str, str]] = []

    for feat_name in MODIFIABLE_FEATURES:
        cats = ALLOWED_VALUES[feat_name]
        cur_val = answers[feat_name]
        cur_idx = cats.index(cur_val)

        low_idx = max(0, cur_idx - STEP_WINDOW)
        high_idx = min(len(cats) - 1, cur_idx + STEP_WINDOW)

        for idx in range(low_idx, high_idx + 1):
            if idx == cur_idx:
                continue
            alt_val = cats[idx]
            candidates.append({**answers, feat_name: alt_val})
            candidate_meta.append((feat_name, cur_val, alt_val))

    if not candidates:
        return []

    if base_stress_index is None:
        batch_inputs = [answers] + candidates
        preds = predict_batch(batch_inputs)
        base_idx = preds[0]["stress_index"]
        alt_preds = preds[1:]
    else:
        base_idx = float(base_stress_index)
        alt_preds = predict_batch(candidates)

    # Keep the best alternative (biggest drop) per modifiable feature
    best_per_feature: Dict[str, Dict[str, Any]] = {}
    for (feat_name, cur_val, alt_val), pred in zip(candidate_meta, alt_preds):
        drop = round(base_idx - pred["stress_index"], 1)
        if drop < MIN_DROP_POINTS:
            continue
        existing = best_per_feature.get(feat_name)
        if existing is None or drop > existing["estimated_stress_index_drop"]:
            best_per_feature[feat_name] = {
                "feature": feat_name,
                "label": FEATURE_MAP[feat_name]["display_label"],
                "current_value": cur_val,
                "suggested_value": alt_val,
                "estimated_stress_index_drop": drop,
                "tip": TIPS.get(feat_name, ""),
            }

    ranked = sorted(
        best_per_feature.values(),
        key=lambda item: item["estimated_stress_index_drop"],
        reverse=True,
    )
    return ranked[:MAX_RECOMMENDATIONS]
