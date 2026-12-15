/**
 * Schema for model results synced from Gigascale-Labs/glassriver
 * (`data/las-model-results.json`).
 *
 * One row is one number a paper reports, as the paper reports it: a model on
 * an eval, under an optional attack and guardrail. A local model extracts it
 * and a second model checks it against glassriver's rubric. Rows the checker
 * failed never reach this file. Rows it marked `uncertain` do, and the page
 * flags them.
 *
 * Fields glassriver keeps but this type leaves out: the source quote, the
 * checker's reason, and the extractor and checker model ids. The sync script
 * drops them.
 */

export type ResultVerdict = "pass" | "uncertain";

export interface ModelResult {
  id: number;
  arxiv_id: string;
  paper_title: string;
  paper_url: string;
  /** ISO date of arXiv v1, or "" when unknown. */
  paper_published: string;
  model: string;
  /** e.g. "Llama"; "" when unknown. */
  model_family: string;
  eval: string;
  /** "" when the row measures no attack. */
  attack: string;
  /** "" when the row measures no guardrail or defence. */
  guardrail: string;
  metric: string;
  value: number;
  /** The number as printed in the paper. */
  value_text: string;
  /** "%", "fraction", "score", "count", or "" when the paper does not say. */
  unit: string;
  higher_is_better: boolean | null;
  n_samples: number | null;
  uncertainty: string;
  /** The grader the paper used, or "" when not stated. */
  judge: string;
  setting: string;
  /** The paper's authors introduced the model, attack or guardrail measured. */
  self_reported: boolean;
  source_kind: "table" | "figure" | "text";
  /** "Table 3", "Figure 2 caption", "paragraph 41". Order in the source. */
  source_ref: string;
  verdict: ResultVerdict;
  /**
   * Rows with equal keys share eval, metric, unit and grader. Equal keys make
   * rows candidates for comparison. They do not make them comparable.
   */
  cohort_key: string;
}

export interface ResultCounts {
  rows: number;
  papers: number;
  models: number;
  evals: number;
  uncertain: number;
}

export interface ResultsDocument {
  generated_at: string;
  counts: ResultCounts;
  rows: ModelResult[];
}
