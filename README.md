# Factors Associated with Player Resignation in Chess

When does an online chess game end in resignation? This study compares completed Lichess games by the losing player's rating, the rating gap, and the time control. A separate prediction exercise asks whether information available before the first move helps predict the ending or the game's length. The findings can help a chess-platform analyst decide what to investigate next.

[Final report (Word)](reports/Final_Report.docx) · [Presentation (Keynote)](dashboard/chess_presentation.key) · [Generated results summary](reports/summary.md)

## Run the analysis

Use Python 3.11 and run these commands from the project root.

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python src/run_notebooks.py
```

On Windows, create the environment with `py -3.11 -m venv .venv` and use `.\.venv\Scripts\python.exe` in place of `python` in the last two commands. The clean-environment run was verified on macOS.

The runner starts a fresh kernel for each notebook. Add `--save-notebooks` to update the outputs saved inside the notebooks. To work interactively, start `jupyter notebook` and use **Restart Kernel and Run All Cells** in this order:

| Stage | What it produces |
| --- | --- |
| [01 Clean and profile](notebooks/01_clean.ipynb) | The cleaned game table, [quality checks](data/processed/quality.csv), and an embedded YData Profiling report |
| [02 Explore](notebooks/02_eda.ipynb) | Seven exploratory figures and the [rating-by-time-control table](data/processed/pivot_rating_control.csv) |
| [03 Test and model](notebooks/03_model.ipynb) | Hypothesis tests, model diagnostics, metrics, coefficients, the confusion matrix, and all exported estimates |

The [requirements file](requirements.txt) pins the analysis environment. Shared functions and paths live in [src/](src/), the random seed is `43`, and generated results go into [data/processed/](data/processed/) and [reports/figures/](reports/figures/). The optional [PowerPoint builder](src/build_pptx_dashboard.mjs) makes a separate deck from those outputs. Run it with `node src/build_pptx_dashboard.mjs` in an environment with `@oai/artifact-tool`. Set `RUNTIME_NODE_MODULES` for a bundled Node modules directory or `CHESS_PYTHON` to select a Python executable.

## Data and preparation

The Kaggle extract contains 20,058 records and 16 columns, with game starts from 17 August 2013 to 4 September 2017 UTC. The publisher lists it under CC0. Coverage is uneven over time and the original API extraction date is unspecified. The [raw CSV](data/raw/games.csv) has MD5 checksum `22a652ce21b9ecc314b979cf6b28d463`. [Dataset source](https://www.kaggle.com/datasets/datasnaek/chess)

One observation is one game. `victory_status` records how it ended, while `winner` records whether White won, Black won, or the game was drawn. The cleaning policy keeps 42 records with an `outoftime` ending and a drawn result. They count toward the distribution of recorded endings and are excluded from comparisons that require a loser.

The raw table has zero missing cells. Cleaning removes 429 exact duplicate rows first. The remaining repeated IDs agree on the analysis fields, so the first occurrence of each ID is kept and another 516 rows are removed. The 945 repeated ID occurrences in the raw data already include the exact duplicates. Validation checks positive ratings and lengths, parseable time controls, and valid ending–winner combinations. It removes no additional rows. IQR rules flag unusual values for review and valid extremes stay in the [cleaned CSV](data/processed/games_cleaned.csv). See the [cleaning code](src/clean.py).

Three derived measures drive the analysis:

- `is_resigned` is 1 for a recorded resignation and 0 otherwise. Its group mean is the resignation rate. Use the group count alongside it to show how many games support that rate.
- `rating_difference` is the absolute gap between the players' ratings. `opponent_advantage` is the eventual winner's rating minus the loser's rating. If a 1400-rated player beats a 1600-rated player, the two values are 200 and −200. The signed measure requires a decisive result.
- Estimated clock seconds are computed as initial minutes × 60 plus increment seconds × 40. A `5+3` game gives 420 seconds and falls into Blitz. The cutoffs between UltraBullet, Bullet, Blitz, Rapid, and Classical are 30, 180, 480, and 1500 seconds. `turns` measures the completed length in half-moves. Each move by either player counts as one half-move. [Lichess time-control rules](https://lichess.org/faq#time-controls)

## Exploratory analysis

| Figure | Population and measure |
| --- | --- |
| [Recorded endings](reports/figures/01_endings.png) | Of 19,113 unique games, 10,695 ended in resignation (56.0%, shared-player 95% CI 54.7–57.2%). Checkmate accounted for 5,974 games, timeout for 1,598, and the recorded draw category for 846. |
| [Resignation length](reports/figures/02_resignation_length.png) | Among resignations, the median completed length was 50 half-moves and the middle half ranged from 33 to 70. |
| [Loser's rating](reports/figures/03_loser_rating.png) | The denominator is all decisive games in the same loser-rating group. For example, 402 of 536 games in the 2100+ group ended in resignation. |
| [Winner's rating advantage](reports/figures/04_rating_advantage.png) | Resignation shares and sample sizes for each interval of the signed winner–loser rating gap, including equal ratings in the 0–199 interval. |
| [Time control](reports/figures/05_time_control.png) | Resignation and time-loss counts are divided by all decisive games of the same control, including checkmates. Rapid had 15,539 games and Classical had 2,682. |
| [Rating and length](reports/figures/06_rating_and_length.png) | A density plot and descriptive trend relate average player rating to completed game length across all cleaned games. |
| [Quarterly coverage](reports/figures/07_quarterly_coverage.png) | Games are grouped by UTC start quarter. A quarterly rate marker requires at least 100 games. |

The largest histogram bin contains 3,108 resignations at 40–59 half-moves. Among decisive games, that is 3,108 of 5,146 (60.4%) in that length bin. The 1–19 bin has fewer resignations but a higher share, with 1,083 of 1,484 (73.0%). Both fractions use completed lengths. To estimate the chance of resigning at a specific point in play, the denominator would have to include all games still underway at that point.

## Hypothesis tests

Pearson's chi-square test checks whether the outcome distribution differs across categorical groups at a reference threshold of α = 0.05. A p-value measures how unusual the test statistic would be under the null and its assumptions. Cramér's V measures the size of the association, and the group rates show its direction. The notebook checks expected counts before interpreting the chi-square approximation.

1. **H1: Do lower-rated losers resign less often?** Across five rating groups, the rate rose from 49.2% below 1200 to 75.0% at 2100 and above. The omnibus test gave `p ≈ 7.44e-83` and `V ≈ 0.146`. The difference between the two endpoint groups was 25.8 percentage points (95% CI 18.9–32.7). The direction comes from the observed rates.
2. **H2: Are resignations more frequent against a higher-rated eventual winner?** Excluding ties in rating, the pooled rates for higher- and lower-rated winners were 58.4% and 59.2% (`p ≈ 0.289`, `V ≈ 0.008`). The higher-rated-winner group had a higher rate within all five loser-rating bins. Applying the same loser-rating weights to both groups gives 59.8% and 56.8%, a difference of 3.0 percentage points (conditional 95% CI 1.1–4.9). The reversal is an instance of Simpson's paradox. Both estimates describe completed games using the eventual winner and loser.
3. **H3: Are time losses more frequent than resignations in short games?** The original question compares two endings within short controls. The notebook also examines whether the mix of those endings varies between short and long controls. Of the four decisive Blitz games, one ended in checkmate and three in resignation. There were zero decisive Bullet or UltraBullet games. Two expected cells fell below five in the short-versus-long table, so the sample cannot settle either question.

The conventional p-values are exploratory because the same players can appear in multiple games. No multiple-testing adjustment was applied. The confidence intervals use dyadic standard errors, which allow dependence between games that share a player in either color. They assume independence between games with no shared player. The [interval calculation](src/dashboard_stats.py) adds game contributions by player and subtracts duplicate contributions for unordered pairs. [Variance method](https://doi.org/10.1093/pan/mpv018)

## Prediction before the first move

Both models use mean player rating, absolute rating gap, estimated clock seconds, and rated status. Outcome, winner, played moves, and completed length are excluded from the inputs. Logistic regression predicts resignation and ridge regression predicts game length in half-moves.

The experiment excludes 516 IDs with conflicting timestamps. The models train on 14,744 earlier completed games and are evaluated on 3,852 games starting on or after 24 August 2017 UTC. One game spans the cutoff and is excluded. Scaling and tuning take place within three expanding validation folds built from the training period.

| Task | Baseline | Model | Holdout result |
| --- | --- | --- | --- |
| Predict resignation | Majority class | Logistic regression | ROC-AUC rises from 0.500 to 0.570, while F1 falls from 0.744 to 0.726 at the default threshold. |
| Predict length | Training mean | Ridge regression | Mean absolute error falls from 26.56 to 26.23 half-moves. |

The holdout spans 12 calendar days and may contain some of the same players as the training period. The modest ranking and length gains warrant caution about use on a different time period or player population. See the [classification metrics](data/processed/classification_metrics.csv), [confusion matrix](data/processed/confusion_matrix.csv), [ridge coefficients](data/processed/regression_coefs.csv), [full estimates](data/processed/insights.csv), and [diagnostics](reports/figures/08_model_diagnostics.png).

## Interpretation and defense

The results describe this historical Lichess sample. The records do not include player motives, position evaluations, or remaining clock time. Rating, time control, and opponent composition can vary together. A follow-up could collect more short games and record board evaluations and clock readings before the decision to resign.

For the defense, use notebook 01 to show why duplicate rows and duplicate IDs are handled separately. In notebook 02, pick a figure and explain its denominator aloud. In notebook 03, use the H2 table to walk through the reversal and the model section to show which inputs are known at prediction time. Keep the report available for the AI assistance disclosure and the full methodology.
