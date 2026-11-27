import { stack } from "@/content/stack";
import { Section } from "@/components/layout/Section";
import { Reveal } from "@/components/ui/Reveal";
import { TechChip } from "@/components/ui/TechChip";

export function Stack() {
  return (
    <Section id="stack" label="Stack" title="Tech stack">
      <Reveal.Group as="ul" stagger={0.025} className="flex flex-wrap gap-2.5">
        {stack.map((tech) => (
          <Reveal.Item as="li" key={tech.name}>
            <TechChip tech={tech} label={tech.name} />
          </Reveal.Item>
        ))}
      </Reveal.Group>
    </Section>
  );
}
