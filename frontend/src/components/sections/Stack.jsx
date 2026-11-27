import { stack } from "@/content/stack";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/ui/Reveal";
import { TechLogo } from "@/components/ui/TechLogo";

export function Stack() {
  return (
    <Section id="stack" label="Stack" title="Tech stack">
      <Reveal.Group as="ul" stagger={0.025} className="flex flex-wrap gap-2">
        {stack.map((tech) => (
          <Reveal.Item
            as="li"
            key={tech.name}
            className="flex h-8 items-center gap-2 rounded-lg bg-surface pr-3 pl-2 text-[13px] font-medium text-foreground shadow-card"
          >
            <TechLogo tech={tech} className="size-4" />
            {tech.name}
          </Reveal.Item>
        ))}
      </Reveal.Group>
    </Section>
  );
}
