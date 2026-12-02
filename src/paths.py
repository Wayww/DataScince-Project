"""Paths shared by the notebooks and build commands."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "games.csv"
PROCESSED = ROOT / "data" / "processed"
CLEANED = PROCESSED / "games_cleaned.csv"
QUALITY = PROCESSED / "quality.csv"
PIVOT = PROCESSED / "pivot_rating_control.csv"
INSIGHTS = PROCESSED / "insights.csv"
COEFFICIENTS = PROCESSED / "regression_coefs.csv"
CLASSIFICATION = PROCESSED / "classification_metrics.csv"
CONFUSION = PROCESSED / "confusion_matrix.csv"

REPORTS = ROOT / "reports"
FIGURES = REPORTS / "figures"
SUMMARY = REPORTS / "summary.md"
DASHBOARD = ROOT / "dashboard" / "chess_presentation.pptx"


def ensure_output_dirs():
    PROCESSED.mkdir(parents=True, exist_ok=True)
    FIGURES.mkdir(parents=True, exist_ok=True)
