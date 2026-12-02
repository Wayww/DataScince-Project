/**
 * Build the editable PowerPoint dashboard from the notebook's exported data.
 * Run from an environment with this project's Python packages, Node and
 * @oai/artifact-tool. RUNTIME_NODE_MODULES can point to a bundled installation.
 */
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { copyFile, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "dashboard", "chess_presentation.pptx");
const require = createRequire(process.env.RUNTIME_NODE_MODULES
  ? path.join(process.env.RUNTIME_NODE_MODULES, "runtime-loader.cjs")
  : import.meta.url);
const { Presentation, PresentationFile } = require("@oai/artifact-tool");
const python = process.env.CHESS_PYTHON || "python";
const values = JSON.parse(execFileSync(python, ["-c", [
  "import json, csv",
  "from src.dashboard_stats import read_insights",
  "from src.paths import QUALITY",
  "with QUALITY.open() as file:",
  "    quality = {r['metric']: int(r['value']) for r in csv.DictReader(file)}",
  "print(json.dumps({'summary': read_insights(), 'quality': quality}, ensure_ascii=True))",
].join("\n")], { cwd: root, encoding: "utf8" }));
const { summary: s, quality: q } = values;
const { model: m, h1, h2, h3 } = s;
const cl = m.classification["Logistic regression"];
const clBase = m.classification["Majority baseline"];
const ridge = m.regression["Ridge regression"];
const regBase = m.regression["Mean baseline"];
const p = Presentation.create({ slideSize: { width: 1280, height: 720 } });

const navy = "#142E4F";
const blue = "#2B6CB0";
const gold = "#E6AA5A";
const ink = "#1A202C";
const muted = "#4A5568";
const pale = "#F4F7FB";
const white = "#FFFFFF";
const font = "Arial";
const absentLine = { style: "solid", fill: "none", width: 0 };
const repo = "https://github.com/Wayww/DataScince-Project";
const number = value => value.toLocaleString("en-US");
const pct = value => (100 * value).toFixed(1) + "%";
const pp = value => (100 * value).toFixed(1);
const bounds = value => pp(value.low) + " to " + pp(value.high);
const score = value => value.toFixed(3);
const pos = (left, top, width, height) => ({ left, top, width, height });

function text(slide, name, content, position, size, options = {}) {
  const shape = slide.shapes.add({ name, geometry: "textbox", position, line: absentLine, fill: "none" });
  shape.text = content;
  shape.text.style = {
    fontSize: size + "pt", typeface: font, color: options.color ?? ink,
    bold: options.bold ?? false, alignment: options.align ?? "left",
    verticalAlignment: "top", insets: 0, wrap: "square",
  };
  return shape;
}

function rectangle(slide, name, position, fill) {
  slide.shapes.add({ name, geometry: "rect", position, fill, line: absentLine });
}

function header(number, title, subtitle) {
  const slide = p.slides.add();
  slide.background.fill = white;
  rectangle(slide, "Header band", pos(0, 0, 1280, 74), navy);
  rectangle(slide, "Header rule", pos(0, 74, 1280, 4), gold);
  rectangle(slide, "Footer band", pos(0, 690, 1280, 30), navy);
  text(slide, "Slide title", title, pos(37, 11, 1125, 38), 23, { color: white, bold: true });
  text(slide, "Slide subtitle", subtitle, pos(38, 48, 1110, 24), 12, { color: gold });
  text(slide, "Slide number", number + " / 8", pos(1160, 23, 80, 25), 12, { color: white, align: "right" });
  text(slide, "Source", "Source: Lichess Chess Game Dataset (Kaggle). Figures and calculations from notebooks 01–03.",
       pos(37, 696, 1190, 18), 9.5, { color: white });
  return slide;
}

function notes(slide, content, source) {
  slide.speakerNotes.text = content + "\n\nSource: " + source;
}

function card(slide, x, y, w, label, value, detail, color = blue) {
  rectangle(slide, label + " background", pos(x, y, w, 102), pale);
  rectangle(slide, label + " marker", pos(x, y, 5, 102), color);
  text(slide, label + " label", label, pos(x + 16, y + 9, w - 28, 22), 11, { color: muted, bold: true });
  text(slide, label + " value", value, pos(x + 16, y + 30, w - 28, 38), 23, { color: navy, bold: true });
  text(slide, label + " detail", detail, pos(x + 16, y + 68, w - 28, 28), 11, { color: muted });
}

function info(slide, label, content, x, y, w, h) {
  text(slide, label + " heading", label, pos(x, y, w, 32), 16, { color: navy, bold: true });
  text(slide, label + " content", content, pos(x, y + 34, w, h), 14);
}

function strip(slide, name, content, y) {
  rectangle(slide, name + " background", pos(38, y, 1204, 48), "#FFF4DF");
  text(slide, name, content, pos(51, y + 11, 1178, 28), 13, { color: navy });
}

async function picture(slide, file, box) {
  const bytes = await readFile(path.join(root, "reports", "figures", file));
  slide.images.add({
    blob: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    contentType: "image/png", alt: file.slice(3, -4).replaceAll("_", " "),
    fit: "contain", position: box,
  });
}

function grid(slide, rows, x, y, widths, height) {
  const table = slide.tables.add({
    rows: rows.length, columns: widths.length, left: x, top: y,
    width: widths.reduce((total, width) => total + width, 0),
    height: rows.length * height, columnWidths: widths, values: rows,
  });
  for (let r = 0; r < rows.length; r++) {
    table.rows[r].height = height;
    for (let c = 0; c < widths.length; c++) {
      const cell = table.getCell(r, c);
      cell.fill = r === 0 ? navy : r % 2 ? pale : white;
      cell.text.style = {
        typeface: font, fontSize: "12pt", color: r === 0 ? white : ink,
        bold: r === 0, verticalAlignment: "middle",
        alignment: c === 0 ? "left" : "right",
        insets: { left: 10, right: 10, top: 4, bottom: 4 },
      };
    }
  }
}

{
  const slide = p.slides.add();
  slide.background.fill = navy;
  rectangle(slide, "Cover rule", pos(0, 0, 20, 720), gold);
  text(slide, "Course", "ANL6301  /  INTRODUCTION TO DATA SCIENCE", pos(65, 80, 1000, 35), 15, { color: gold, bold: true });
  text(slide, "Title", "Factors Associated with\nPlayer Resignation in Chess", pos(63, 143, 1150, 130), 38, { color: white, bold: true });
  text(slide, "Question", "Which game and player characteristics are associated with resignation?", pos(66, 303, 1144, 52), 20, { color: white });
  [
    ["Stakeholder", "Chess-platform analyst"],
    ["Unit of observation", "One row is one game"],
    ["Source", "Lichess games via Kaggle"],
  ].forEach(([label, content], index) => {
    const x = 66 + index * 389;
    rectangle(slide, label + " card", pos(x, 400, 366, 100), "#1B3A62");
    text(slide, label, label, pos(x + 15, 413, 335, 23), 12, { color: gold, bold: true });
    text(slide, label + " detail", content, pos(x + 15, 448, 335, 35), 16, { color: white });
  });
  text(slide, "Authors", "Kostin Artem, Kim Vladislav, Pak Stanislav  /  Group IT2-2314", pos(66, 560, 1140, 43), 17, { color: white });
  text(slide, "Period", s.first_date + " to " + s.last_date + " UTC", pos(66, 627, 1140, 34), 12, { color: gold });
  notes(slide, "Ask the research question and explain how a platform analyst could use the results to prioritize further measurement.", "notebooks/01_clean.ipynb");
}

{
  const slide = header(2, "Data quality and cleaning", "From the original CSV to one record per game");
  [
    ["Raw records", number(q.raw_rows), q.raw_columns + " fields"],
    ["Exact duplicates", number(q.exact_duplicate_rows), "Removed first"],
    ["Repeated IDs", number(q.additional_duplicate_rows_removed), "Further rows removed"],
    ["Missing cells", number(q.missing_raw_cells), "In the raw CSV"],
    ["Unique games", number(q.cleaned_rows), "Retained for analysis"],
  ].forEach(([label, value, detail], i) => card(slide, 38 + 243 * i, 107, 232, label, value, detail));
  info(slide, "How duplicate records were handled",
       "Check repeated IDs for disagreement on players, ratings, outcome, length and clock. Retain the first record when these fields agree.",
       44, 255, 560, 125);
  info(slide, "Checks for valid extremes",
       "Valid long games and unusual ratings were kept. The IQR rule flagged " + q.turns_iqr_flags + " lengths, " + q.white_rating_iqr_flags + " white ratings and " + q.black_rating_iqr_flags + " black ratings.",
       651, 255, 565, 125);
  info(slide, "Timeout draws", number(q.draws_recorded_as_outoftime) + " games have a recorded timeout ending and no winner. They stay in the overall ending counts.", 44, 426, 568, 128);
  info(slide, "Model eligibility", number(m.excluded_for_timestamp_conflicts) + " IDs with conflicting timestamps were excluded from the temporal modeling sample.", 651, 426, 565, 128);
  strip(slide, "Quality takeaway", "The descriptive analysis retains " + number(s.games) + " unique games. The chronological models require consistent dates.", 608);
  notes(slide, "Walk through exact duplicates, repeated IDs, categorical validity and the difference between game-ending labels and winner labels.", "notebooks/01_clean.ipynb and data/processed/quality.csv");
}

{
  const slide = header(3, "Key indicators", "All cleaned games and the decisive subset");
  const cards = [
    ["Unique games", number(s.games), "All recorded endings"],
    ["Decisive games", number(s.decisive_games), "Known winner and loser"],
    ["Resignations", number(s.outcomes.resign), "Most frequent ending"],
    ["Resignation rate", pct(s.overall_ci.estimate), "95% CI " + bounds(s.overall_ci) + "%"],
    ["Median resigned length", s.length_summary["0.5"] + " half-moves", "Middle half: 33 to 70"],
    ["Rating endpoint gap", pp(h1.gap.estimate) + " pp", "95% CI " + bounds(h1.gap) + " pp"],
  ];
  cards.forEach(([label, value, detail], i) => card(slide, 38 + (i % 3) * 405, 104 + Math.floor(i / 3) * 123, 392, label, value, detail));
  grid(slide, [
    ["Recorded ending", "Games", "Share of all unique games"],
    ...Object.entries(s.outcomes).map(([label, count]) => [
      { resign: "Resignation", mate: "Checkmate", outoftime: "Timeout", draw: "Draw" }[label],
      number(count), pct(count / s.games),
    ]),
  ], 42, 365, [405, 265, 529], 46);
  notes(slide, "Name the denominator next to each KPI. The overall resignation interval and rating endpoint interval allow dependence between two games that share a player.", "notebooks/02_eda.ipynb and notebooks/03_model.ipynb");
}

{
  const slide = header(4, "Exploratory analysis: endings and game length", "An overall rate and the lengths of completed resignations");
  await picture(slide, "01_endings.png", pos(38, 118, 594, 370));
  await picture(slide, "02_resignation_length.png", pos(649, 118, 594, 370));
  info(slide, "The most frequent ending", pct(s.overall_ci.estimate) + " of unique games ended in resignation. Timeout includes drawn games with that recorded ending.", 48, 506, 555, 96);
  info(slide, "Typical length of a resignation", "The median was 50 half-moves. The right tail includes some much longer games.", 659, 506, 553, 96);
  strip(slide, "Length interpretation", "The histogram uses completed games with resignation. A risk by turn would require the games still in play.", 619);
  notes(slide, "Reveal the two plots in order. Clarify the switch from all cleaned games to the subset ending in resignation.", "notebooks/02_eda.ipynb, figures 01–02");
}

{
  const slide = header(5, "Exploratory analysis: ratings and controls", "Resignation rates and sample sizes across groups");
  await picture(slide, "03_loser_rating.png", pos(37, 100, 594, 254));
  await picture(slide, "05_time_control.png", pos(649, 100, 594, 254));
  await picture(slide, "04_rating_advantage.png", pos(37, 369, 594, 254));
  info(slide, "What the group plots show",
       "Loser-rating groups range from " + pct(s.rating_groups["<1200"].rate) + " to " + pct(s.rating_groups["2100+"].rate) + ". Four decisive Blitz games leave little evidence for that category.",
       690, 393, 520, 90);
  info(slide, "Compare eventual winners within bins",
       "Pooled rates are close. The outcome changes direction after standardizing for the loser's rating.",
       690, 521, 520, 90);
  notes(slide, "The rating and time-control rates use decisive games. Checkmates are part of the time-control denominator. Find the rating–length and quarterly plots in the Word report if asked.", "notebooks/02_eda.ipynb, figures 03–07");
}

{
  const slide = header(6, "Hypotheses and uncertainty", "Exploratory comparisons with an emphasis on assumptions and interpretation");
  const points = [
    ["H1. Loser rating", "H₀: Resignation and loser-rating group are independent.",
      "p = " + h1.p.toExponential(2) + ", V = " + score(h1.v),
      "The observed rate rises across groups. The endpoint contrast is " + pp(h1.gap.estimate) + " pp, with dyadic 95% CI " + bounds(h1.gap) + " pp."],
    ["H2. Eventual winner", "H₀: Pooled resignation rates are equal for higher- and lower-rated eventual winners.",
      "Pooled p = " + score(h2.p),
      pct(h2.pooled.Stronger) + " vs " + pct(h2.pooled.Weaker) + " pooled. With common loser-rating weights: " + pct(h2.standardized.Stronger) + " vs " + pct(h2.standardized.Weaker) + "."],
    ["H3. Short controls", "H₀: Ending and short/long control are independent among resignations and time losses.",
      h3.eligible_short + " eligible short games",
      "Three resignations and zero time losses. The association test and the within-short comparison both remain inconclusive."],
  ];
  points.forEach(([label, nullHypothesis, result, meaning], i) => {
    const x = 38 + 405 * i;
    rectangle(slide, label + " panel", pos(x, 116, 391, 446), pale);
    rectangle(slide, label + " accent", pos(x, 116, 391, 5), i === 2 ? gold : blue);
    text(slide, label, label, pos(x + 17, 139, 356, 44), 18, { color: navy, bold: true });
    text(slide, label + " null hypothesis", nullHypothesis, pos(x + 17, 214, 354, 101), 15);
    text(slide, label + " result", result, pos(x + 17, 329, 354, 61), 18, { color: blue, bold: true });
    text(slide, label + " interpretation", meaning, pos(x + 17, 400, 351, 136), 14);
  });
  strip(slide, "Assumption", "Repeated players affect independence. Dyadic intervals allow dependence when two games share a player.", 610);
  notes(slide, "State each null hypothesis. H1 uses a five-by-two Pearson table. H2 is retrospective because winner and loser roles are assigned after the result. H3 has two expected cells below five. The fixed-weight H2 interval is 1.1 to 4.9 pp.", "notebooks/03_model.ipynb");
}

{
  const slide = header(7, "Models", "The same " + number(m.test) + " later games evaluate both tasks");
  grid(slide, [
    ["Classifier", "F1", "ROC-AUC"],
    ["Majority rule", score(clBase.F1), score(clBase["ROC-AUC"])],
    ["Logistic regression", score(cl.F1), score(cl["ROC-AUC"])],
  ], 39, 109, [275, 115, 182], 43);
  grid(slide, [
    ["Length model", "MAE (half-moves)"],
    ["Mean rule", regBase.MAE.toFixed(2)],
    ["Ridge regression", ridge.MAE.toFixed(2)],
  ], 665, 109, [303, 272], 43);
  await picture(slide, "08_model_diagnostics.png", pos(37, 267, 737, 294));
  info(slide, "Timing and leakage",
       number(m.train) + " games train the models. Test begins " + m.cutoff + ". Inputs are rating, rating gap, clock and rated status.",
       799, 282, 433, 89);
  info(slide, "Interpretation",
       "The classifier ranks better than the constant baseline and loses F1 at the default threshold. Ridge lowers MAE by " +
       (regBase.MAE - ridge.MAE).toFixed(2) + " half-moves.",
       799, 439, 430, 127);
  strip(slide, "Model takeaway", "These pre-game inputs offer limited predictive value on the recorded holdout.", 619);
  notes(slide, "Explain three expanding validation folds, scaling within folds, and the chronological holdout. Winner, played moves, recorded ending and completed length stay out of features. Discuss the confusion matrix and residual spread.", "notebooks/03_model.ipynb");
}

{
  const slide = header(8, "Decisions for a platform analyst", "Priorities for follow-up measurement");
  const actions = [
    ["Report rating segments", "Show resignation shares together with sample sizes and intervals."],
    ["Compare eventual winners within bins", "Give both groups the same mix of loser ratings and label the retrospective comparison."],
    ["Collect more fast games", "Oversample Blitz and faster controls before comparing those endings."],
    ["Add board and clock readings", "Capture position evaluations and time remaining before the resignation decision."],
    ["Validate on a later cohort", "Compare against the same simple rules before using either model operationally."],
  ];
  actions.forEach(([label, content], i) => {
    const y = 102 + i * 103;
    rectangle(slide, label + " panel", pos(38, y, 1204, 91), pale);
    text(slide, label, label, pos(59, y + 11, 1157, 29), 17, { color: navy, bold: true });
    text(slide, label + " detail", content, pos(59, y + 46, 1157, 31), 14);
  });
  text(slide, "Repository", repo, pos(58, 632, 1150, 30), 14, { color: blue, bold: true }).hyperlink = { uri: repo, isExternal: true };
  notes(slide, "Finish with action items, then note that this is a convenience sample of historical online games. Direct interested readers to the report and source project.", repo);
}

await mkdir(path.dirname(output), { recursive: true });
const scratch = await mkdtemp(path.join(tmpdir(), "chess-dashboard-"));
try {
  const draft = path.join(scratch, "chess_presentation.pptx");
  await (await PresentationFile.exportPptx(p)).save(draft);
  await copyFile(draft, output);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
console.log(path.relative(root, output));
