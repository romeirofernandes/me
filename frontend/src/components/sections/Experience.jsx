import { useState } from "react";
import { experience } from "@/content/experience";
import { Section } from "@/components/layout/Section";
import { ExpandableRow } from "@/components/ui/ExpandableRow";
import { Reveal } from "@/components/ui/Reveal";
import { RowList } from "@/components/ui/RowList";
import { TechChip } from "@/components/ui/TechChip";
import { LogoBox } from "@/components/ui/LogoBox";
import { stackByName } from "@/content/stack";
import ApiIcon from "@hugeicons/core-free-icons/ApiIcon";
import CloudServerIcon from "@hugeicons/core-free-icons/CloudServerIcon";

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
                <LogoBox src={job.logo} tone={job.logoTone} padded={job.logoPadded} />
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
              <ul className="mt-4 flex flex-wrap gap-2">
                {job.skills.map((skill) => (
                  <li key={skill}>
                    <TechChip size="sm" tech={stackByName.get(skill.toLowerCase())} icon={SKILL_ICONS[skill]} label={skill} />
                  </li>
                ))}
              </ul>
            </ExpandableRow>
          </Reveal.Item>
        ))}
      </RowList>
    </Section>
  );
}
