"""
ml/src/analysis_by_level.py
===========================
Phase 7 — Career-level (job_level) analysis.

Computes aggregate statistics, Monte-Carlo permutation chi-square test,
Cramer's V, Kruskal-Wallis test, age-group breakdown, and top 5 SHAP drivers
per job_level (reusing ml/src/explain.py).

Saves:
  - artifacts/insights.json (aggregates only, NO raw rows or personal data)
  - artifacts/figures/13_stress_by_level_pct.png
  - artifacts/figures/14_top_drivers_by_level.png
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any, Dict, List

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from scipy import stats

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ml.src.explain import compute_global_shap  # noqa: E402
from shared.features import ALLOWED_VALUES, TARGET  # noqa: E402

CLEAN_CSV = PROJECT_ROOT / "data" / "processed" / "clean.csv"
ARTIFACTS_DIR = PROJECT_ROOT / "artifacts"
FIG_DIR = ARTIFACTS_DIR / "figures"
INSIGHTS_PATH = ARTIFACTS_DIR / "insights.json"

N_PERMUTATIONS = 10000
RANDOM_STATE = 42


def _monte_carlo_chi2(
    level_codes: np.ndarray,
    stress_codes: np.ndarray,
    n_levels: int,
    n_classes: int,
    n_perm: int = N_PERMUTATIONS,
    seed: int = RANDOM_STATE,
) -> Dict[str, Any]:
    """
    Compute observed chi-square, expected counts, Cramer's V, and a
    Monte-Carlo permutation p-value (preserving row and column marginals).
    """
    obs_table = np.zeros((n_levels, n_classes), dtype=int)
    np.add.at(obs_table, (level_codes, stress_codes), 1)

    chi2_obs, asymptotic_p, dof, expected = stats.chi2_contingency(
        obs_table, correction=False
    )
    n_total = int(obs_table.sum())
    min_dim = min(n_levels - 1, n_classes - 1)
    cramers_v = float(np.sqrt(chi2_obs / (n_total * min_dim)))

    # Permute stress_codes across respondents; marginals stay fixed so `expected`
    # is constant across all 10,000 permutations.
    rng = np.random.default_rng(seed)
    ge_count = 0
    for _ in range(n_perm):
        perm_stress = rng.permutation(stress_codes)
        perm_table = np.zeros((n_levels, n_classes), dtype=int)
        np.add.at(perm_table, (level_codes, perm_stress), 1)
        chi2_perm = float(np.sum((perm_table - expected) ** 2 / expected))
        if chi2_perm >= chi2_obs - 1e-12:
            ge_count += 1

    mc_p_value = float((ge_count + 1) / (n_perm + 1))

    return {
        "chi2_statistic": round(float(chi2_obs), 4),
        "dof": int(dof),
        "asymptotic_p_value": round(float(asymptotic_p), 4),
        "monte_carlo_permutations": n_perm,
        "monte_carlo_p_value": round(mc_p_value, 4),
        "cramers_v": round(cramers_v, 4),
        "min_expected_count": round(float(expected.min()), 2),
        "cells_with_expected_lt_5": int((expected < 5).sum()),
    }


def _save_figures(
    levels: List[str],
    stress_classes: List[str],
    level_stats: List[Dict[str, Any]],
    drivers_by_level: Dict[str, List[Dict[str, Any]]],
) -> None:
    FIG_DIR.mkdir(parents=True, exist_ok=True)
    sns.set_theme(style="whitegrid", context="notebook")

    # ── Figure 13: Stacked bar chart of stress_level % by job_level ────
    colors = {"Low": "#16A34A", "Medium": "#D97706", "High": "#DC2626"}
    fig, ax = plt.subplots(figsize=(8.5, 5.2))
    x = np.arange(len(levels))
    bottoms = np.zeros(len(levels))

    for cls in stress_classes:
        pcts = np.array([row["stress_percentages"][cls] for row in level_stats])
        cnts = [row["stress_counts"][cls] for row in level_stats]
        bars = ax.bar(
            x,
            pcts,
            bottom=bottoms,
            width=0.55,
            label=cls,
            color=colors[cls],
            edgecolor="#FFFFFF",
            linewidth=1.0,
        )
        for idx, (bar, pct, cnt) in enumerate(zip(bars, pcts, cnts)):
            if pct >= 7:
                ax.text(
                    bar.get_x() + bar.get_width() / 2,
                    bottoms[idx] + pct / 2,
                    f"{cnt} ({pct:.0f}%)",
                    ha="center",
                    va="center",
                    color="#FFFFFF",
                    fontweight="bold",
                    fontsize=9.5,
                )
        bottoms += pcts

    x_labels = [f"{row['job_level']}\n(n = {row['n']})" for row in level_stats]
    ax.set_xticks(x)
    ax.set_xticklabels(x_labels)
    ax.set_ylim(0, 108)
    ax.set_ylabel("Share of respondents (%)")
    ax.set_title("Stress Level Distribution by Job Level (n = 68)", fontsize=13, fontweight="bold")
    ax.legend(title="Stress Level", loc="upper right", frameon=True)
    fig.text(
        0.5,
        0.01,
        "Caption: Percentage and count of Low, Medium, and High stress responses per job level in this 68-row sample.",
        ha="center",
        fontsize=9,
        style="italic",
        color="#374151",
    )
    fig.tight_layout(rect=[0, 0.04, 1, 1])
    fig.savefig(FIG_DIR / "13_stress_by_level_pct.png", dpi=150, bbox_inches="tight")
    plt.close(fig)

    # ── Figure 14: Three small panels of top 5 SHAP drivers per level ──
    fig, axes = plt.subplots(1, 3, figsize=(14, 4.5), sharex=False)
    for ax, lvl_row in zip(axes, level_stats):
        lvl = lvl_row["job_level"]
        top5 = list(reversed(drivers_by_level[lvl]))
        labels = [d["label"] for d in top5]
        vals = [d["mean_abs_stress_push"] for d in top5]
        bars = ax.barh(labels, vals, color="#4F46E5", edgecolor="#1F2937", linewidth=0.5)
        max_v = max(vals) if vals else 0.1
        for bar, v in zip(bars, vals):
            ax.text(
                v + max_v * 0.03,
                bar.get_y() + bar.get_height() / 2,
                f"{v:.3f}",
                va="center",
                fontsize=8.5,
            )
        ax.set_xlim(0, max_v * 1.28)
        ax.set_title(f"{lvl} (n = {lvl_row['n']})", fontsize=11, fontweight="bold")
        ax.set_xlabel("Mean |stress_push|")

    fig.suptitle("Top 5 Indicative SHAP Drivers by Job Level", fontsize=13, fontweight="bold")
    fig.text(
        0.5,
        0.01,
        "Caption: Mean |SHAP(High) - SHAP(Low)| per job level on the 68 training rows; indicative only due to small group sizes.",
        ha="center",
        fontsize=9,
        style="italic",
        color="#374151",
    )
    fig.tight_layout(rect=[0, 0.05, 1, 0.94])
    fig.savefig(FIG_DIR / "14_top_drivers_by_level.png", dpi=150, bbox_inches="tight")
    plt.close(fig)


def run_analysis() -> Dict[str, Any]:
    df = pd.read_csv(CLEAN_CSV, keep_default_na=False)
    levels = ALLOWED_VALUES["job_level"]
    stress_classes = TARGET["categories"]  # ["Low", "Medium", "High"]
    age_groups = ALLOWED_VALUES["age_group"]
    stress_score_map = {cls: idx for idx, cls in enumerate(stress_classes)}

    df["stress_score"] = df[TARGET["name"]].map(stress_score_map)

    level_stats: List[Dict[str, Any]] = []
    drivers_by_level: Dict[str, List[Dict[str, Any]]] = {}
    age_breakdown: Dict[str, Dict[str, Any]] = {}
    score_groups: List[np.ndarray] = []

    for lvl in levels:
        sub = df[df["job_level"] == lvl].copy()
        n_lvl = int(len(sub))
        score_groups.append(sub["stress_score"].to_numpy(dtype=float))

        counts = {cls: int((sub[TARGET["name"]] == cls).sum()) for cls in stress_classes}
        pcts = {
            cls: round(100.0 * counts[cls] / n_lvl, 1) if n_lvl else 0.0
            for cls in stress_classes
        }
        mean_score = round(float(sub["stress_score"].mean()), 3) if n_lvl else 0.0

        level_stats.append(
            {
                "job_level": lvl,
                "n": n_lvl,
                "stress_counts": counts,
                "stress_percentages": pcts,
                "mean_ordinal_stress_score": mean_score,
            }
        )

        # Age-group share per job level (confounding check)
        age_counts = {ag: int((sub["age_group"] == ag).sum()) for ag in age_groups}
        age_pcts = {
            ag: round(100.0 * age_counts[ag] / n_lvl, 1) if n_lvl else 0.0
            for ag in age_groups
        }
        age_breakdown[lvl] = {"counts": age_counts, "percentages": age_pcts}

        # Top 5 SHAP drivers using ml/src/explain.py's compute_global_shap()
        shap_df = compute_global_shap(sub).head(5)
        drivers_by_level[lvl] = [
            {
                "feature": row["feature"],
                "label": row["label"],
                "mean_abs_stress_push": round(float(row["mean_abs_stress_push"]), 4),
                "mean_stress_push": round(float(row["mean_stress_push"]), 4),
            }
            for _, row in shap_df.iterrows()
        ]

    # Statistical tests
    lvl_to_code = {lvl: i for i, lvl in enumerate(levels)}
    level_codes = df["job_level"].map(lvl_to_code).to_numpy(dtype=int)
    stress_codes = df["stress_score"].to_numpy(dtype=int)

    chi2_res = _monte_carlo_chi2(
        level_codes, stress_codes, len(levels), len(stress_classes)
    )
    kw_stat, kw_p = stats.kruskal(*score_groups)

    sizes_text = ", ".join(f"{r['job_level']} n={r['n']}" for r in level_stats)
    caveats = [
        f"Small group sizes ({sizes_text}; total n={len(df)}): percentages and rankings can shift with just a few responses.",
        "Age overlaps with job level in this sample (most Junior respondents are 22-28 while Senior respondents skew older), so job-level differences may partly reflect age.",
        "SHAP drivers per level are computed on rows the final Random Forest model was trained on and are indicative only.",
        "All survey answers are self-reported and cross-sectional: these patterns show association in this sample, not causation.",
    ]

    insights: Dict[str, Any] = {
        "total_n": int(len(df)),
        "stress_classes": stress_classes,
        "levels": level_stats,
        "statistical_tests": {
            **chi2_res,
            "kruskal_wallis_statistic": round(float(kw_stat), 4),
            "kruskal_wallis_p_value": round(float(kw_p), 4),
        },
        "age_group_by_level": age_breakdown,
        "top_drivers_by_level": drivers_by_level,
        "caveats": caveats,
    }

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    with open(INSIGHTS_PATH, "w", encoding="utf-8") as f:
        json.dump(insights, f, indent=2)

    _save_figures(levels, stress_classes, level_stats, drivers_by_level)
    return insights


def main() -> None:
    insights = run_analysis()
    print("=" * 70)
    print("PHASE 7 — CAREER-LEVEL (JOB_LEVEL) ANALYSIS")
    print("=" * 70)
    print(f"Total rows: {insights['total_n']}\n")

    print("--- Stress distribution & mean ordinal score (Low=0, Med=1, High=2) ---")
    for row in insights["levels"]:
        print(
            f"  {row['job_level']:<20} n={row['n']:<2} | "
            f"counts={row['stress_counts']} | "
            f"pcts={row['stress_percentages']} | "
            f"mean_score={row['mean_ordinal_stress_score']}"
        )

    print("\n--- Statistical tests ---")
    for k, v in insights["statistical_tests"].items():
        print(f"  {k}: {v}")

    print("\n--- Age group share by job level (confounding check) ---")
    for lvl, ag in insights["age_group_by_level"].items():
        print(f"  {lvl:<20} counts={ag['counts']} | pcts={ag['percentages']}")

    print("\n--- Top 5 SHAP drivers per job level ---")
    for lvl, drivers in insights["top_drivers_by_level"].items():
        print(f"  {lvl}:")
        for i, d in enumerate(drivers, 1):
            print(
                f"    {i}. {d['label']} ({d['feature']}): "
                f"mean|push|={d['mean_abs_stress_push']:.4f}, "
                f"mean_push={d['mean_stress_push']:+.4f}"
            )

    print(f"\nSaved {INSIGHTS_PATH}")
    print(f"Saved {FIG_DIR / '13_stress_by_level_pct.png'}")
    print(f"Saved {FIG_DIR / '14_top_drivers_by_level.png'}")


if __name__ == "__main__":
    main()
