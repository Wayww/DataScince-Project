# Presentation outline: Factors Associated with Player Resignation in Chess

This is slide content, not a PowerPoint file. The five source figures are in `reports/figures/`.

## 1. Topic and aim

Factors Associated with Player Resignation in Chess

Explore associations with rating, opponent rating, game length and time control. The data do not disclose psychological motives.

## 2. Dataset

- Kaggle Chess Game Dataset, collected from Lichess.
- 20,058 raw rows and 16 columns.
- One observation is a recorded game; `turns` counts half-moves.
- Source: https://www.kaggle.com/datasets/datasnaek/chess

## 3. Data profiling and cleaning

- No missing raw cells; 429 exact duplicate rows.
- 945 repeated ID occurrences. No conflicts in the analysis fields.
- After deduplication: 19,113 unique games.
- IQR outliers were flagged, not automatically deleted.

## 4. How games ended

- Resignation: 10,695 of 19,113 games, or 56.0%.
- Figure: `figures/01_endings.png`.
- Recorded timeouts include games drawn on time.

## 5. Ratings and resignation

- Among decisive games: 49.2% resignation for losers rated below 1200 versus 75.0% for those rated 2100 or higher.
- Stronger eventual winner: 58.4%; weaker eventual winner: 59.2%.
- Figures: `figures/03_loser_rating.png` and `figures/04_rating_advantage.png`.

## 6. Game length and time control

- Median length among resignations: 50 half-moves.
- Only four decisive Blitz games and no Bullet or UltraBullet games.
- Figures: `figures/02_resignation_length.png` and `figures/05_time_control.png`.
- Lichess time categories: https://lichess.org/faq

## 7. Hypothesis tests

- Rating groups: significant association, p = 7.44 × 10⁻⁸³, Cramér's V = 0.146.
- Stronger versus weaker winner: p = 0.289, V = 0.008; the proposed direction is unsupported.
- Short controls: inconclusive; expected frequencies too low for chi-square.

## 8. Conclusions and limitations

- Resignation rates differ across loser-rating groups in this sample.
- Observational associations do not prove causation or reveal motives.
- Repeated players affect test independence; the sample is not necessarily representative.
