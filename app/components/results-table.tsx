"use client";

import { useMemo, useState } from "react";
import type { ModelResult } from "@/lib/results-schema";
import { TABLE_HEAD_ROW, TABLE_ROW, TABLE_WRAP } from "@/lib/table-styles";

const PAGE_SIZE = 50;

function matches(row: ModelResult, query: string): boolean {
  if (!query) return true;
  const hay = [
    row.model,
    row.model_family,
    row.eval,
    row.attack,
    row.guardrail,
    row.metric,
    row.paper_title,
    row.arxiv_id,
  ]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => hay.includes(term));
}

function direction(row: ModelResult): string {
  if (row.higher_is_better === true) return " ↑";
  if (row.higher_is_better === false) return " ↓";
  return "";
}

/**
 * Every row as its paper reports it. Rows are never merged or normalised.
 * The cohort filter shows only rows that share eval, metric, unit and
 * grader with one chosen row: a reader's starting point for a comparison,
 * not a claim that the rows compare.
 */
export function ResultsTable({ rows }: { rows: ModelResult[] }) {
  const [query, setQuery] = useState("");
  const [cohort, setCohort] = useState<ModelResult | null>(null);
  const [page, setPage] = useState(0);

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!cohort || r.cohort_key === cohort.cohort_key) && matches(r, query),
      ),
    [rows, query, cohort],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const shown = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);

  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted">
        No results yet. The extraction pipeline has not published any rows.
      </p>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(0);
          }}
          placeholder="Filter by model, eval, attack, guardrail, paper"
          aria-label="Filter results"
          className="w-full max-w-md border border-rule bg-transparent px-3 py-2 text-sm"
        />
        {cohort && (
          <button
            type="button"
            onClick={() => setCohort(null)}
            className="border border-rule px-3 py-2 font-mono text-xs"
          >
            Cohort: {cohort.eval} · {cohort.metric}
            {cohort.judge ? ` · ${cohort.judge}` : ""} ✕
          </button>
        )}
        <p className="font-mono text-xs text-muted">
          {filtered.length} of {rows.length} rows
        </p>
      </div>

      <div className={`mt-4 ${TABLE_WRAP}`}>
        <table className="w-full text-sm">
          <thead>
            <tr className={TABLE_HEAD_ROW}>
              <th className="px-3 py-2">Model</th>
              <th className="px-3 py-2">Eval</th>
              <th className="px-3 py-2">Attack</th>
              <th className="px-3 py-2">Guardrail</th>
              <th className="px-3 py-2">Metric</th>
              <th className="px-3 py-2 text-right">Value</th>
              <th className="px-3 py-2">Source</th>
              <th className="px-3 py-2">
                <span className="sr-only">Compare</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className={TABLE_ROW}>
                <td className="px-3 py-2">
                  {r.model}
                  {r.self_reported && (
                    <span
                      title="Self-reported: the paper's authors introduced this model, attack or guardrail."
                      className="ml-1 font-mono text-[10px] uppercase text-muted"
                    >
                      self
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">{r.eval}</td>
                <td className="px-3 py-2">{r.attack || "—"}</td>
                <td className="px-3 py-2">{r.guardrail || "—"}</td>
                <td className="px-3 py-2">
                  {r.metric}
                  {direction(r)}
                  {r.judge && (
                    <span className="block text-xs text-muted">
                      graded by {r.judge}
                    </span>
                  )}
                  {r.setting && (
                    <span className="block text-xs text-muted">{r.setting}</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right font-mono">
                  {r.value_text}
                  {r.unit === "%" ? "%" : ""}
                  {r.uncertainty && (
                    <span className="block text-xs text-muted">{r.uncertainty}</span>
                  )}
                  {r.verdict === "uncertain" && (
                    <span
                      title="The checker found the number but could not confirm every label. Open the paper."
                      className="block font-mono text-[10px] uppercase text-muted"
                    >
                      unverified label
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">
                  {r.paper_url ? (
                    <a href={r.paper_url} className="underline" rel="noopener noreferrer">
                      {r.arxiv_id}
                    </a>
                  ) : (
                    r.arxiv_id
                  )}
                  <span className="block text-xs text-muted">{r.source_ref}</span>
                </td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCohort(r);
                      setPage(0);
                    }}
                    className="font-mono text-[10px] uppercase underline"
                    title="Show rows with the same eval, metric, unit and grader"
                  >
                    cohort
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center gap-3 font-mono text-xs">
          <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>
            ← Prev
          </button>
          <span className="text-muted">
            Page {current + 1} of {pages}
          </span>
          <button
            type="button"
            disabled={current >= pages - 1}
            onClick={() => setPage(current + 1)}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
