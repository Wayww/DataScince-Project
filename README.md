# Factors Associated with Player Resignation in Chess

I started with a simple question. When someone loses a game of online chess, under what conditions does the game end in resignation rather than checkmate or a loss on time? I could count resignations directly, but a count would tell me little about how resignation varies across players or games. For that, I needed to decide which games belonged in each comparison and what to divide by.

This is an exploratory study of completed Lichess games. Each observation is one game. The dataset records the ending, ratings, time control and moves, so I can compare patterns in those fields. It has no record of a player's reasons for resigning. A separate prediction exercise tests what can be learned from information known before play. The intended reader is a chess-platform analyst deciding which patterns merit further study.

[Final report (PDF)](reports/Final_Report.pdf) · [Presentation (PowerPoint)](reports/chess_presentation.pptx) · [Russian beginner’s guide with worked examples](docs/START_HERE_RU.md)

## 1. Start with a dataset that records how games end

I used the [Chess Game Dataset from Kaggle](https://www.kaggle.com/datasets/datasnaek/chess) because `victory_status` records resignation separately from checkmate, timeout and draw. I also needed `winner`, both players' ratings, `turns` and `increment_code` to make the comparisons. The original file contains **20,058 rows and 16 columns**. Keeping the [raw CSV](data/raw/games.csv) intact means the checks and transformations can be repeated from the same input. Its MD5 checksum is `22a652ce21b9ecc314b979cf6b28d463`.

The Kaggle publisher lists the data under CC0. The recorded start dates span 17 August 2013 through 4 September 2017 UTC. This is a selection of Lichess games, with uneven coverage over time. The original API extraction date is unspecified.

I put the work in a [Jupyter notebook](notebooks/chess_analysis.ipynb) so the code, intermediate tables and plots can be read in execution order. Pandas handles the table operations, NumPy is used to derive values from columns, and Matplotlib and Seaborn produce the plots. SciPy calculates the tests and scikit-learn handles the prediction exercise. The notebook also creates the YData Profiling report before it changes the source table.

## 2. Profile the raw file before deciding what to clean

I checked the column types, missing values, counts of unique values and duplicate rows. I also looked at the distributions of ratings and game length, flagged unusual values with the interquartile range rule, and examined numerical correlations. A long game can be a genuine observation, so an IQR flag alone is insufficient grounds for dropping it. [Full profiling report](reports/profiling_report.html)

There were **no missing cells**, but there were **429 exact duplicate rows** and **945 repeated occurrences of a game ID**. Those counts overlap. The repeated IDs matter because the analysis is about games, and counting a game twice would give it extra weight.

## 3. Keep one record per game and validate the fields used

I removed the 429 exact duplicates first. For the IDs still appearing more than once, I compared the player IDs, ratings, winner, ending, number of half-moves and time control. No repeated ID disagreed on those fields, so I kept the first record for each ID and removed **516** more rows. Some fields outside that comparison can differ, which is why the first-record rule matters if the cleaned file is reused for another question.

I checked for missing required fields, nonpositive ratings or half-move counts, malformed time controls and invalid combinations of winner and ending. No additional rows failed those checks. A game can have `victory_status = outoftime` and `winner = draw`, so I kept those records. The result is **19,113 unique games**, including **18,225 with a winner**. The notebook asserts that the cleaned IDs are unique and writes the [processed CSV](data/processed/games_cleaned.csv).

## 4. Derive the variables needed for each comparison

I encoded a resignation as `is_resigned = 1` and all other endings as `0`. The mean of that column in a group is its resignation rate. For example, if 30 of 50 games end in resignation, the column sums to 30 and its mean is 0.60.

The CSV gives separate ratings for white and black. I used the recorded winner to derive `winner_rating` and `loser_rating`. Draws stay in the overall counts, while these derived fields are left empty for draws. I grouped loser ratings into five intervals to compare rates and show how many games support each estimate.

I kept two ways of describing the rating gap. `rating_difference` is the absolute gap between the players. `opponent_advantage` is the winner's rating minus the loser's, so it preserves which player was rated higher. The signed gap is the one used for the opponent comparison. It is defined after the result is known.

For time control, I split values such as `5+3` into initial minutes and increment seconds. I used the Lichess rule of initial seconds plus 40 increments because the increment can change a game's speed category. Under that rule, `5+3` gives 420 seconds and falls in Blitz. The derived category describes the clock setting. The `turns` column measures the number of half-moves actually played, with one move by either player counting as one half-move. [Lichess time-control rules](https://lichess.org/faq#time-controls)

## 5. Choose a denominator before making each plot

Comparing raw counts across rating or time-control groups would mostly tell me which groups are larger. I used rates for those comparisons and kept the sample sizes visible. The length histogram uses counts because it answers a different question.

| Question | Measure and population | Figure |
| --- | --- | --- |
| How do games end? | Percentage of all **19,113** unique games by recorded ending. Games drawn on time remain in `outoftime` | [Recorded endings](reports/figures/01_endings.png) |
| How long are games that end in resignation? | Counts by half-move interval among the **10,695** resignations. This describes the length of completed games and does not estimate the chance of resigning on a given move | [Length histogram](reports/figures/02_resignation_length.png) |
| Do resignation rates differ by the loser's rating? | Resignations divided by all games with a winner in each loser rating group | [Loser rating](reports/figures/03_loser_rating.png) |
| Does the gap between winner and loser ratings matter? | The same rate, grouped by the signed gap rather than the loser's rating alone | [Winner's rating advantage](reports/figures/04_rating_advantage.png) |
| How do resignation and time losses vary by control? | Both counts divided by all games with a winner in each time-control category. Checkmates remain in the denominator | [Time control](reports/figures/05_time_control.png) |
| How does game length vary with average rating? | All cleaned games in a density plot with a descriptive trend | [Rating and length](reports/figures/06_rating_and_length.png) |
| How much of the sample comes from each quarter? | All cleaned games grouped by UTC start quarter. Rate markers require at least 100 games per quarter | [Quarterly coverage](reports/figures/07_quarterly_coverage.png) |

Resignation was the most common ending, at **56.0%** of all unique games. The median game length among resignations was **50 half-moves**. Among games with a winner, the resignation rate rose from **49.2%** below a loser rating of 1200 to **75.0%** at 2100 and above.

## 6. Test the hypotheses and check what each test can support

The comparisons use categorical groups and categorical outcomes, so I used contingency tables and chi-square tests of independence. The notebook reports p-values alongside **Cramér's V**, which describes the strength of association. I used a significance threshold of 0.05 and checked the observed rates separately for direction. A chi-square test can detect differences across categories, but it does not test for an ordered trend by itself.

1. **Lower-rated losers resign less often.** Rates increased across the five observed rating groups. The overall association test gave `p ≈ 7.44e-83` and `V ≈ 0.146`. The table shows the direction, while the test evaluates whether resignation and rating group are independent.
2. **Players resign more often against higher-rated opponents.** In the notebook's pooled comparison, the resignation rate was **58.4%** when the winner was higher-rated and **59.2%** when the winner was lower-rated. Equal ratings were excluded. The test gave `p ≈ 0.289` and `V ≈ 0.008`. The higher-rated winner group had a higher resignation rate within each loser-rating group. Using a common set of weights across those groups gives **59.8% vs. 56.8%**. The two samples differ in their mix of losing-player ratings. Both comparisons use the eventual winner and describe completed games.
3. **Short time controls see more time losses than resignations.** The notebook compares the mix of resignations and time losses across short and long controls. The original wording also raises a distinct question about which ending is more frequent *within* short controls. There were four Blitz games with a winner and no Bullet or UltraBullet games with a winner. After excluding checkmate to compare only the two endings, the short group had **three resignations and zero time losses**. The expected counts were too small for a reliable chi-square approximation. The sample cannot settle either version of the question about short controls.

Repeated players weaken the independence assumption of Pearson's tests. I used dyadic standard errors for the overall rate and the H1 and H2 contrasts. They allow games to be dependent if they share a player across either color. The overall rate's 95% interval is **54.7% to 57.2%**. The H1 endpoint contrast is **25.8 percentage points** (95% interval **18.9 to 32.7**). The standardized H2 contrast is **3.0 percentage points** (95% interval **1.1 to 4.9**, conditional on the observed weights). The intervals assume games with no shared players are independent. [Dyadic variance method](https://doi.org/10.1093/pan/mpv018)

## 7. Ask what can be predicted before play

The two model targets are whether a game ends in resignation and how many half-moves it lasts. Both models use mean player rating, absolute rating gap, estimated clock seconds and rated status. The eventual winner, played moves and final game length are unavailable before play, so those fields stay outside the inputs.

I excluded 516 IDs with conflicting recorded timestamps from the temporal experiment. The models trained on 14,744 earlier completed games and were evaluated on 3,852 games starting on or after 24 August 2017 UTC. One game crossed the cutoff. Scaling and tuning ran inside three expanding validation folds on training data.

| Task | Baseline | Model | Holdout comparison |
| --- | --- | --- | --- |
| Resignation | Majority rule | Logistic regression | F1 **0.744 → 0.726**, ROC-AUC **0.500 → 0.570** |
| Game length | Training mean | Ridge regression | MAE **26.56 → 26.23 half-moves** |

The classifier ranks games slightly better than the constant baseline but loses F1 at the default threshold. The length model reduces the average absolute error by about a third of a half-move. The holdout covers only the last 12 calendar days and can contain players seen during training. [Model diagnostics](reports/figures/08_model_diagnostics.png) · [Computed results](reports/analysis_results.json)

## 8. Decide how far the results can be taken

The clearest pattern in this sample is the rise in resignation rates across loser rating groups. The opponent comparison shows why it matters to check the makeup of the groups before making a broad claim. The time-control comparison shows a different problem: a percentage based on four games can look precise even when it has little evidence behind it.

These are observational results from one Lichess sample. Some players contribute several games, which weakens the independence assumption behind the tests. The p-values are exploratory and have not been adjusted for multiple comparisons. Ratings may also be difficult to compare across time controls. To study resignation decisions more directly, I would want board evaluations and clock readings recorded before the game ended. To test the short-control hypothesis, I would first need a sample with more short games and a precise definition of the comparison.

## Reproduce the analysis

Use Python 3.11 and run these commands from the repository root.

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
jupyter notebook notebooks/chess_analysis.ipynb
```

In Jupyter, select **Kernel → Restart Kernel and Run All Cells**. The notebook can resolve paths from the repository root or the `notebooks` directory. For a fresh kernel run from the command line:

```bash
python -m jupyter nbconvert --execute --to notebook --inplace --ExecutePreprocessor.timeout=1200 notebooks/chess_analysis.ipynb
```

The run regenerates the cleaned CSV, profiling HTML, eight PNG figures and the JSON results. The profiling cell takes longer than the other cells and may emit a package deprecation notice. The notebook sets seed `43` and resolves paths relative to the project. [Pinned dependencies](requirements.txt) · [Defense notes](reports/defense.md) · [Presentation outline](reports/presentation_outline.md)
