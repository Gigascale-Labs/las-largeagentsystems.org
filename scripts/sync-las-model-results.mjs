#!/usr/bin/env node
/**
 * Pulls model results from Gigascale-Labs/glassriver (a pipeline that reads
 * arXiv papers with local models and copies out safety eval numbers) down to
 * a static JSON file this site reads.
 *
 * Fields this script drops, so a page cannot render them by accident:
 * `source_quote` (the paper's own text, up to 300 characters a row; the
 * paper link is enough), `verdict_reason`, `extractor`, `judge_model`.
 * The upstream export already excludes rows its checker failed.
 *
 * Usage: node scripts/sync-las-model-results.mjs
 */

import { writeFile } from "node:fs/promises";
import path from "node:path";

const SOURCE_URL =
  process.env.LAS_MODEL_RESULTS_URL ||
  "https://raw.githubusercontent.com/Gigascale-Labs/glassriver/main/data/results.json";
const OUTPUT_PATH =
  process.env.LAS_MODEL_RESULTS_OUTPUT ||
  path.join(process.cwd(), "data", "las-model-results.json");

const KEEP = [
  "id", "arxiv_id", "paper_title", "paper_url", "paper_published",
  "model", "model_family", "eval", "attack", "guardrail",
  "metric", "value", "value_text", "unit", "higher_is_better",
  "n_samples", "uncertainty", "judge", "setting", "self_reported",
  "source_kind", "source_ref", "verdict", "cohort_key",
];

function trimRow(row) {
  const out = {};
  for (const key of KEEP) out[key] = row?.[key] ?? null;
  return out;
}

const res = await fetch(SOURCE_URL);
if (res.status === 404) {
  // glassriver has not published results.json yet: keep the committed file.
  console.log(`No results published yet (404 for ${SOURCE_URL}). Nothing to do.`);
  process.exit(0);
}
if (!res.ok) {
  console.error(`Fetch failed ${res.status} for ${SOURCE_URL}`);
  process.exit(1);
}
const doc = await res.json();
const rows = (Array.isArray(doc.rows) ? doc.rows : [])
  .filter((r) => r?.verdict === "pass" || r?.verdict === "uncertain")
  .map(trimRow);

await writeFile(
  OUTPUT_PATH,
  JSON.stringify({ generated_at: doc.generated_at ?? "", rows }, null, 1) + "\n",
);
console.log(`Wrote ${rows.length} rows to ${OUTPUT_PATH}`);
