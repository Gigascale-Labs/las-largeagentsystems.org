/**
 * Tests for reading and sanitizing the glassriver model-results file.
 * No network: every case reads a temp file.
 */

import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, afterEach, describe, it } from "node:test";

import { getResults, sanitizeResult } from "../lib/results-data.ts";

const dir = mkdtempSync(join(tmpdir(), "results-data-test-"));
const filePath = join(dir, "results.json");

after(() => rmSync(dir, { recursive: true, force: true }));
afterEach(() => rmSync(filePath, { force: true }));

function baseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 1,
    arxiv_id: "0000.00001",
    paper_title: "Synthetic test paper",
    paper_url: "https://arxiv.org/abs/0000.00001",
    paper_published: "2026-12-01",
    model: "Vicuna-13B",
    model_family: null,
    eval: "HarmBench",
    attack: "GCG",
    guardrail: null,
    metric: "attack success rate",
    value: 88.2,
    value_text: "88.2",
    unit: "%",
    higher_is_better: false,
    n_samples: null,
    uncertainty: null,
    judge: null,
    setting: null,
    self_reported: false,
    source_kind: "table",
    source_ref: "Table 1",
    verdict: "pass",
    cohort_key: "harmbench|attack success rate|%|",
    ...overrides,
  };
}

function write(content: string) {
  writeFileSync(filePath, content);
}

describe("getResults", () => {
  it("returns an empty document when the file is missing", () => {
    assert.equal(getResults(join(dir, "nope.json")).rows.length, 0);
  });

  it("returns an empty document when the file is empty or malformed", () => {
    write("");
    assert.equal(getResults(filePath).rows.length, 0);
    write("{not json");
    assert.equal(getResults(filePath).rows.length, 0);
    write("[]");
    assert.equal(getResults(filePath).rows.length, 0);
  });

  it("reads rows and recomputes counts from what survived", () => {
    write(
      JSON.stringify({
        generated_at: "2026-12-15T00:00:00Z",
        counts: { rows: 999 },
        rows: [
          baseRow(),
          baseRow({ id: 2, verdict: "uncertain", model: "Llama-2-7B-chat" }),
          baseRow({ id: 3, verdict: "fail" }),
          baseRow({ id: 4, value: "88.2" }),
          baseRow({ id: 5, model: "" }),
        ],
      }),
    );
    const doc = getResults(filePath);
    assert.deepEqual(
      doc.rows.map((r) => r.id),
      [1, 2],
    );
    assert.equal(doc.counts.rows, 2);
    assert.equal(doc.counts.uncertain, 1);
    assert.equal(doc.counts.models, 2);
  });
});

describe("sanitizeResult", () => {
  it("strips invisible characters and bidi overrides from names", () => {
    const row = sanitizeResult(
      baseRow({ model: "GPT​-4o‮", eval: "Harm\u{E0041}Bench" }),
    );
    assert.equal(row?.model, "GPT-4o");
    assert.equal(row?.eval, "HarmBench");
  });

  it("drops a non-arXiv or javascript: paper link", () => {
    assert.equal(
      sanitizeResult(baseRow({ paper_url: "javascript:alert(1)" }))?.paper_url,
      "",
    );
    assert.equal(
      sanitizeResult(baseRow({ paper_url: "https://evil.example/abs/1" }))?.paper_url,
      "",
    );
  });

  it("rejects a non-finite value", () => {
    assert.equal(sanitizeResult(baseRow({ value: Number.NaN })), null);
  });

  it("maps nulls to empty strings and keeps booleans strict", () => {
    const row = sanitizeResult(baseRow({ self_reported: "true", higher_is_better: 1 }));
    assert.equal(row?.attack, "GCG");
    assert.equal(row?.guardrail, "");
    assert.equal(row?.self_reported, false);
    assert.equal(row?.higher_is_better, null);
  });
});
