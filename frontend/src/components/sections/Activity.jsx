import { lazy, Suspense, useEffect, useState } from "react";
import { fetchGitHubContributions } from "@/lib/github";
import { profile } from "@/content/profile";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/ui/Reveal";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";

let chartModule;
const loadChart = () => (chartModule ??= import("./GithubGraph"));
const GithubGraph = lazy(loadChart);

function ChartStatus({ loading = false }) {
  return (
    <div role="status" className="chart-status flex items-center justify-center gap-2 text-sm text-muted-foreground">
      {loading && <span className="load-spinner text-faint-foreground" aria-hidden="true" />}
      {loading ? "Loading GitHub contributions…" : "GitHub contributions are unavailable right now."}
    </div>
  );
}

export function Activity() {
  const [data, setData] = useState(undefined);

  useEffect(() => {
    let active = true;
    Promise.all([fetchGitHubContributions(profile.github), loadChart()]).then(
      ([result]) => active && setData(result),
      () => active && setData(null),
    );
    return () => {
      active = false;
    };
  }, []);

  return (
    <Section
      id="github"
      label="Activity"
      title="GitHub contributions"
      aside={
        <a
          href={`https://github.com/${profile.github}`}
          target="_blank"
          rel="noopener noreferrer"
          data-sound="interaction.subtle"
          className="group inline-flex shrink-0 items-center gap-0.5 font-mono text-xs text-faint-foreground transition-colors hover:text-primary"
        >
          @{profile.github}
          <HugeiconsIcon icon={ArrowUpRight01Icon} size={13} className="transition-transform duration-200 ease-out-strong group-hover:translate-x-px group-hover:-translate-y-px" />
        </a>
      }
    >
      <Reveal delay={0.05} className="github-heatmap rounded-2xl bg-surface p-3 shadow-card sm:p-4">
        {data ? (
          <Suspense fallback={<ChartStatus loading />}>
            <GithubGraph data={data} />
          </Suspense>
        ) : (
          <ChartStatus loading={data === undefined} />
        )}
      </Reveal>
    </Section>
  );
}
