# Defense script: Factors Associated with Player Resignation in Chess

## Speech, approximately 3–5 minutes

**Slide 1 — Topic and purpose.** My project is called “Factors Associated with Player Resignation in Chess”. I chose chess because a game can end in several different ways, and resignation is a clear event recorded in the data. My aim was to examine whether resignation is associated with rating, the opponent's rating, game length and time control. The dataset does not record the psychological reasons for a player's decision, so I do not claim to explain those motives.

**Slide 2 — Data.** I used the Chess Game Dataset from Kaggle, collected from Lichess. It contains 20,058 records and 16 columns. The fields used include the game ID, ratings, the winner, the ending, the time control and `turns`, which counts half-moves. I used Python in Jupyter Notebook with Pandas, NumPy, Matplotlib, Seaborn, SciPy and YData Profiling.

**Slide 3 — Profiling and cleaning.** I profiled the original data before changing anything. There were no missing cells, but there were 429 identical rows and 945 repeated ID occurrences. I removed exact duplicates, checked repeated IDs for conflicts in the fields used in the analysis, and then retained one row per ID. There were no conflicts in those fields. This left 19,113 unique games. I checked for unusual values but did not automatically delete valid extremes. The raw file remains unchanged.

**Slide 4 — Endings.** Resignation was the most common recorded ending: 10,695 games, or 56.0% of all cleaned games. The chart also shows checkmate, timeouts and draws. A game that was drawn on time is recorded in the timeout category, which is why the recorded ending and the winner must be considered separately.

**Slide 5 — Ratings.** I calculated the losing player's rating for decisive games and compared the fraction of those games ending in resignation. The rate was 49.2% for losers rated under 1200 and 75.0% for those rated 2100 or above. A chi-square test showed an association across the rating groups, with p below 0.001 and Cramér's V of 0.146. I also compared games where the eventual winner had a higher or lower rating. The rates were 58.4% and 59.2%, respectively, and that comparison did not show a statistically significant association at the 5% level.

**Slide 6 — Length and time control.** The median length of games ending in resignation was 50 half-moves. This is a distribution of completed resigned games, so it does not tell us the probability of resignation at a given point in a game. To classify time controls, I used the Lichess rule that combines initial time with 40 increments. Most games were Rapid or Classical. There were only four decisive Blitz games and no Bullet or UltraBullet games, so the dataset cannot support a reliable conclusion about shorter time controls.

**Slide 7 — Hypotheses.** The first hypothesis, that lower-rated players resign less often, was supported by the observed rates and an overall association test. The second, that players resign more often against a stronger opponent, was not supported by the comparison. The third, that short-control games more often end on time than in resignation, was inconclusive: only three short-control games met the two-ending filter, and expected cell counts were too small for a reliable chi-square approximation. An inconclusive result is different from proof that no relationship exists.

**Slide 8 — Conclusion and limits.** The main pattern in this dataset is an association between the losing player's rating and resignation. This is an observational analysis, so it cannot prove that rating causes resignation. The same player may appear in multiple games, which weakens the independence assumption of the statistical tests. Other factors, including time control and the position on the board, may also matter. The dataset does not tell us why an individual player chose to resign.

## Possible questions

**Why this dataset?** It contains game endings, ratings, game length and time controls in one public dataset. It also provides enough observations for descriptive comparisons. It is a convenience sample, not a representative sample of all chess games.

**What is data profiling?** It is the initial assessment of data structure and quality: types, missing values, duplicates, distributions, unusual values, cardinality and numerical correlations. The HTML report documents the original data before cleaning.

**Why remove duplicate IDs?** The analysis unit is a game, so counting the same ID repeatedly would overweight that game. I first checked whether repeated IDs disagreed in the fields used for the analysis. They did not, so I retained the first row for each ID; some other fields may differ.

**Why use proportions?** Groups contain different numbers of games. A raw count can be larger simply because the group itself is larger. A proportion compares the fraction ending in resignation within each group.

**Why chi-square and Cramér's V?** Chi-square tests whether categorical variables are associated. Cramér's V describes the magnitude of association on a scale from 0 to 1. Neither establishes causation. Expected cell frequencies and independence must be considered.

**Why is the third test inconclusive?** Only three Blitz-or-shorter games remain after restricting the sample to resignations and timeouts. Two of four expected counts are below five. The usual chi-square approximation is unreliable, so no meaningful p-value or effect size is claimed.

**Why exclude draws from loser-rating analysis?** A draw has no losing player. Draws remain in the overall analysis and in the cleaned dataset.

**Does p < 0.05 prove the hypothesis?** No. It provides evidence against a null model under the test assumptions. The observed direction and effect size must also be examined; repeated players and exploratory testing limit interpretation.

**Why no machine learning?** The project is about describing and testing associations. Simple descriptive statistics and chi-square tests match that goal, and no prediction requirement was specified.
