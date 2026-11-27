import { lazy, Suspense, useEffect, useState } from "react";
import { fetchGitHubContributions } from "@/lib/github";

let chartModule;
const loadChart = () => chartModule ??= import("./GithubGraph");
const GithubGraph = lazy(loadChart);

function ChartStatus({ loading = false }) {
  return (
    <div className="github-heatmap github-heatmap-placeholder rounded-xl border border-white/10 p-4 text-sm" role="status">
      {loading && <span className="github-load-indicator" aria-hidden="true" />}
      {loading ? "Loading GitHub contributions…" : "GitHub contributions are unavailable right now."}
    </div>
  );
}

export default function GithubActivity() {
  const [data, setData] = useState(undefined);
  useEffect(() => {
    let active = true;
    Promise.all([fetchGitHubContributions("romeirofernandes"), loadChart()]).then(([result]) => {
      if (active) setData(result);
    }, () => {
      if (active) setData(null);
    });
    return () => { active = false; };
  }, []);

  if (!data) return <ChartStatus loading={data === undefined} />;
  return (
    <Suspense fallback={<ChartStatus loading />}>
      <GithubGraph data={data} />
    </Suspense>
  );
}
