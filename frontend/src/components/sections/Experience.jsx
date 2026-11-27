import { useState } from "react";
import { experience } from "@/content/experience";
import { Section } from "@/components/layout/Section";
import { ExpandableRow } from "@/components/ui/ExpandableRow";
import { Reveal } from "@/components/ui/Reveal";
import { RowList } from "@/components/ui/RowList";
import { TechLogo } from "@/components/ui/TechLogo";
import { stackByName } from "@/content/stack";
import { HugeiconsIcon } from "@hugeicons/react";
import { ApiIcon, CloudServerIcon } from "@hugeicons/core-free-icons";

// Skills with no brand behind them get a plain icon instead.
const SKILL_ICONS = { "API Design": ApiIcon, Serverless: CloudServerIcon };

export function Experience() {
  const [open, setOpen] = useState(experience[0].id);

  return (
    <Section id="experience" label="Experience" title="Places I've worked at">
      <RowList>
        {experience.map((job) => (
          <Reveal.Item as="li" key={job.id}>
            <ExpandableRow
              open={open === job.id}
              onToggle={() => setOpen((current) => (current === job.id ? null : job.id))}
              leading={
                <img
                  src={job.logo}
                  alt=""
                  width={32}
                  height={32}
                  loading="lazy"
                  decoding="async"
                  className="size-8 shrink-0 rounded-md bg-white object-contain shadow-sm ring-1 ring-black/10 dark:ring-white/10"
                />
              }
              title={job.company}
              meta={job.position}
              trailing={job.period}
            >
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-faint-foreground">
                <span>{job.type}</span>
                <span aria-hidden="true">·</span>
                <span>{job.location}</span>
                <span aria-hidden="true" className="sm:hidden">·</span>
                <span className="sm:hidden">{job.period}</span>
              </p>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted-foreground">
                {job.description.map((item) => (
                  <li key={item} className="relative pl-4 before:absolute before:top-[0.6em] before:left-0 before:size-1 before:rounded-full before:bg-primary/60">
                    {item}
                  </li>
                ))}
              </ul>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {job.skills.map((skill) => {
                  const tech = stackByName.get(skill.toLowerCase());
                  return (
                    <li
                      key={skill}
                      className="flex h-7 items-center gap-1.5 rounded-md bg-surface pr-2.5 pl-2 text-xs font-medium text-foreground shadow-card"
                    >
                      {tech ? (
                        <TechLogo tech={tech} className="size-3.5" />
                      ) : (
                        <HugeiconsIcon icon={SKILL_ICONS[skill]} size={14} className="text-muted-foreground" />
                      )}
                      {skill}
                    </li>
                  );
                })}
              </ul>
            </ExpandableRow>
          </Reveal.Item>
        ))}
      </RowList>
    </Section>
  );
}
