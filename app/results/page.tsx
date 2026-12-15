import type { Metadata } from "next";
import { Nav } from "../components/nav";
import { Footer } from "../components/footer";
import { ResultsTable } from "../components/results-table";
import { getResults, RESULTS_SOURCE_REPO_URL } from "@/lib/results-data";

export const metadata: Metadata = {
  title: "Model results - LargeAgentSystems.org",
  description:
    "Safety eval results for models, attacks and guardrails, as reported in arXiv papers.",
};

/** Not in the nav yet: the data is a pilot. */
export default function ResultsPage() {
  const { rows, counts, generated_at } = getResults();

  return (
    <div className="flex flex-1 flex-col">
      <Nav />
      <main className="flex-1 px-6 py-24 md:px-12">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
            Model results
          </p>
          <h1 className="mt-4 max-w-2xl font-serif text-3xl font-semibold leading-tight md:text-4xl">
            Safety results, as each paper reports them.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-muted">
            A local model reads each paper and copies out the numbers. A
            second model checks each number against the paper. Nobody has
            re-run these evaluations. Papers differ in prompts, graders and
            budgets, so two rows rarely compare directly. A row marked
            &ldquo;self&rdquo; reports on the paper&rsquo;s own model, attack
            or guardrail. Source:{" "}
            <a href={RESULTS_SOURCE_REPO_URL} className="underline">
              glassriver
            </a>
            .
          </p>
          {rows.length > 0 && (
            <p className="mt-2 font-mono text-xs text-muted">
              {counts.rows} rows · {counts.papers} papers · {counts.models} models ·{" "}
              {counts.evals} evals · {counts.uncertain} with an unverified label
              {generated_at ? ` · updated ${generated_at.slice(0, 10)}` : ""}
            </p>
          )}
          <div className="mt-8">
            <ResultsTable rows={rows} />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
