"""Cleaning, feature derivation and the cleaned CSV's category schema."""

import numpy as np
import pandas as pd

from src.paths import CLEANED

REQUIRED = {
    "id", "rated", "turns", "victory_status", "winner", "white_rating",
    "black_rating", "increment_code", "white_id", "black_id",
    "created_at", "last_move_at",
}
ANALYSIS_FIELDS = [
    "white_id", "black_id", "winner", "victory_status", "turns",
    "white_rating", "black_rating", "increment_code",
]
RATING_LABELS = ["<1200", "1200–1499", "1500–1799", "1800–2099", "2100+"]
TIME_LABELS = ["UltraBullet", "Bullet", "Blitz", "Rapid", "Classical"]


def clean_games(raw):
    missing = REQUIRED.difference(raw.columns)
    if missing:
        raise ValueError(f"Missing raw columns: {', '.join(sorted(missing))}")

    df = raw.drop_duplicates().copy()
    exact_duplicates = len(raw) - len(df)
    conflicts = df.groupby("id")[ANALYSIS_FIELDS].nunique(dropna=False).gt(1).any(axis=1)
    df = df.loc[~df.id.isin(conflicts[conflicts].index)].copy()
    before_dedup = len(df)
    df = df.drop_duplicates(subset="id").copy()
    repeated_ids = before_dedup - len(df)

    status = df.victory_status
    winners = df.winner
    decisive = winners.isin(["white", "black"])
    valid = (
        df[sorted(REQUIRED)].notna().all(axis=1)
        & df.id.astype(str).str.strip().ne("")
        & df.turns.gt(0) & df.white_rating.gt(0) & df.black_rating.gt(0)
        & df.increment_code.str.fullmatch(r"\d+\+\d+", na=False)
        & status.isin(["resign", "mate", "outoftime", "draw"])
        & winners.isin(["white", "black", "draw"])
        & ((status.eq("draw") & winners.eq("draw")) | status.eq("outoftime")
           | (status.isin(["resign", "mate"]) & decisive))
    )
    df = df.loc[valid].copy()
    assert df.id.is_unique

    df["is_resigned"] = df.victory_status.eq("resign").astype(int)
    df["rating_difference"] = (df.white_rating - df.black_rating).abs()
    white_won, black_won = df.winner.eq("white"), df.winner.eq("black")
    df["loser_rating"] = np.where(white_won, df.black_rating, np.where(black_won, df.white_rating, np.nan))
    df["winner_rating"] = np.where(white_won, df.white_rating, np.where(black_won, df.black_rating, np.nan))
    df["opponent_advantage"] = df.winner_rating - df.loser_rating
    df["rating_group"] = pd.cut(
        df.loser_rating, [-np.inf, 1200, 1500, 1800, 2100, np.inf],
        right=False, labels=RATING_LABELS,
    )
    df[["initial_time", "increment"]] = df.increment_code.str.split("+", expand=True, regex=False).astype(int)
    seconds = df.initial_time * 60 + df.increment * 40
    df["time_control"] = pd.cut(
        seconds, [-1, 30, 180, 480, 1500, np.inf], right=False, labels=TIME_LABELS,
    )
    assert df.time_control.notna().all()
    assert df.loc[df.winner.eq("draw"), "loser_rating"].isna().all()

    quality = {
        "raw_rows": len(raw), "raw_columns": len(raw.columns), "missing_raw_cells": int(raw.isna().sum().sum()),
        "exact_duplicate_rows": exact_duplicates, "repeated_id_occurrences_raw": int(raw.id.duplicated().sum()),
        "conflicting_analysis_ids": int(conflicts.sum()), "additional_duplicate_rows_removed": repeated_ids,
        "invalid_rows_removed": int((~valid).sum()), "cleaned_rows": len(df),
        "decisive_games": int(df.winner.ne("draw").sum()),
        "draws_recorded_as_outoftime": int((df.winner.eq("draw") & df.victory_status.eq("outoftime")).sum()),
    }
    return df, quality


def read_cleaned(path=CLEANED):
    df = pd.read_csv(path, float_precision="round_trip")
    df["rating_group"] = pd.Categorical(df.rating_group, categories=RATING_LABELS, ordered=True)
    df["time_control"] = pd.Categorical(df.time_control, categories=TIME_LABELS, ordered=True)
    return df
