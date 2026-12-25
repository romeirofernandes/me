import { Subheading } from "@/components/ui/Subheading";
import { Reveal } from "@/components/ui/Reveal";
import { art } from "@/content/art";
import { ArtCell } from "@/components/layout/ArtCell";

export function Section({ id, label, title, aside, children, revealHeading = true }) {
  const Heading = revealHeading ? Reveal : "div";
  return (
    <section id={id} className="relative px-4 py-12 sm:py-14" aria-labelledby={`${id}-title`}>
      <Heading className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <Subheading>{label}</Subheading>
          <h2 id={`${id}-title`} className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
            {title}
          </h2>
        </div>
        {aside}
      </Heading>
      {children}
      <ArtCell side="left" scene={art[id]?.left} />
      <ArtCell side="right" scene={art[id]?.right} />
    </section>
  );
}
