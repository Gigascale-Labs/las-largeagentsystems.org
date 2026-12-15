import { existsSync, readFileSync } from "fs";
import { join } from "path";
// Explicit .ts extension: tests/results-data.test.mts imports this module
// under Node's type stripping. See lib/papers-data.ts.
import { sanitizeText } from "./sanitize.ts";
import type {
  ModelResult,
  ResultCounts,
  ResultsDocument,
} from "./results-schema";

const RESULTS_JSON_PATH = join(process.cwd(), "data", "las-model-results.json");

export const RESULTS_SOURCE_REPO_URL =
  "https://github.com/Gigascale-Labs/glassriver";

/**
 * Every string here is third-party text: the paper's authors wrote it, and a
 * model copied it out. `sanitizeText` strips invisible and control
 * characters and caps length (docs/untrusted-input.md).
 */
const LIMITS = {
  arxiv_id: 40,
  title: 500,
  name: 200,
  metric: 200,
  value_text: 40,
  short: 300,
  url: 2048,
} as const;

const SOURCE_KINDS = new Set(["table", "figure", "text"]);

function safeUrl(value: unknown): string {
  const cleaned = sanitizeText(str(value), LIMITS.url);
  return /^https:\/\/arxiv\.org\//i.test(cleaned) ? cleaned : "";
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function text(value: unknown, max: number): string {
  return sanitizeText(str(value), max);
}

function bool(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

/** One row, cleaned. `null` when a field the table needs is missing. */
export function sanitizeResult(raw: unknown): ModelResult | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const value = typeof r.value === "number" && Number.isFinite(r.value) ? r.value : null;
  const verdict = r.verdict === "pass" || r.verdict === "uncertain" ? r.verdict : null;
  const row: ModelResult = {
    id: typeof r.id === "number" ? r.id : 0,
    arxiv_id: text(r.arxiv_id, LIMITS.arxiv_id),
    paper_title: text(r.paper_title, LIMITS.title),
    paper_url: safeUrl(r.paper_url),
    paper_published: text(r.paper_published, 20),
    model: text(r.model, LIMITS.name),
    model_family: text(r.model_family, LIMITS.name),
    eval: text(r.eval, LIMITS.name),
    attack: text(r.attack, LIMITS.name),
    guardrail: text(r.guardrail, LIMITS.name),
    metric: text(r.metric, LIMITS.metric),
    value: value ?? 0,
    value_text: text(r.value_text, LIMITS.value_text),
    unit: text(r.unit, 20),
    higher_is_better: bool(r.higher_is_better),
    n_samples:
      typeof r.n_samples === "number" && Number.isInteger(r.n_samples)
        ? r.n_samples
        : null,
    uncertainty: text(r.uncertainty, 100),
    judge: text(r.judge, LIMITS.name),
    setting: text(r.setting, LIMITS.short),
    self_reported: r.self_reported === true,
    source_kind: SOURCE_KINDS.has(str(r.source_kind))
      ? (r.source_kind as ModelResult["source_kind"])
      : "text",
    source_ref: text(r.source_ref, 100),
    verdict: verdict ?? "uncertain",
    cohort_key: text(r.cohort_key, 1000),
  };
  if (value === null || verdict === null) return null;
  if (!row.arxiv_id || !row.model || !row.eval || !row.metric || !row.value_text) {
    return null;
  }
  return row;
}

const EMPTY: ResultsDocument = {
  generated_at: "",
  counts: { rows: 0, papers: 0, models: 0, evals: 0, uncertain: 0 },
  rows: [],
};

/** Counts recomputed from the rows that survived cleaning. */
export function countResults(rows: ModelResult[]): ResultCounts {
  return {
    rows: rows.length,
    papers: new Set(rows.map((r) => r.arxiv_id)).size,
    models: new Set(rows.map((r) => r.model)).size,
    evals: new Set(rows.map((r) => r.eval)).size,
    uncertain: rows.filter((r) => r.verdict === "uncertain").length,
  };
}

/**
 * Server-only. Reads the synced file. Missing, empty or unparseable gives an
 * empty document, never a throw.
 */
export function getResults(path: string = RESULTS_JSON_PATH): ResultsDocument {
  if (!existsSync(path)) return EMPTY;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return EMPTY;
  }
  if (!parsed || typeof parsed !== "object") return EMPTY;
  const doc = parsed as Record<string, unknown>;
  const rows = (Array.isArray(doc.rows) ? doc.rows : [])
    .map(sanitizeResult)
    .filter((r): r is ModelResult => r !== null);
  return {
    generated_at: text(doc.generated_at, 40),
    counts: countResults(rows),
    rows,
  };
}
