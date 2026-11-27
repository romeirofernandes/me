import { Subheading } from "@/components/ui/Subheading";
import { Reveal } from "@/components/ui/Reveal";
import { cn } from "@/lib/utils";
import { art } from "@/content/art";
import { ArtCell } from "@/components/layout/ArtCell";

export function Section({ id, label, title, aside, className, children }) {
  return (
    <section id={id} className={cn("relative px-4 py-12 sm:py-14", className)} aria-labelledby={title ? `${id}-title` : undefined}>
      {(label || title) && (
        <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div>
            {label && <Subheading>{label}</Subheading>}
            {title && (
              <h2 id={`${id}-title`} className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
                {title}
              </h2>
            )}
          </div>
          {aside}
        </Reveal>
      )}
      {children}
      <ArtCell side="left" piece={art[id]?.left} />
      <ArtCell side="right" piece={art[id]?.right} />
    </section>
  );
}
