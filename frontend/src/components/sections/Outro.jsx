import { profile } from "@/content/profile";
import { Reveal } from "@/components/ui/Reveal";
import Signature from "@/components/ui/Signature";
import { ArtCell } from "@/components/layout/ArtCell";
import { art } from "@/content/art";

export function Outro() {
  return (
    <section id="outro" className="relative px-4 py-16 text-center sm:py-24">
      <Reveal as="blockquote" className="mx-auto max-w-md">
        <p className="font-display text-xl leading-snug font-medium tracking-tight text-balance sm:text-2xl">
          <span aria-hidden="true" className="text-primary">“</span>
          {profile.quote}
          <span aria-hidden="true" className="text-primary">”</span>
        </p>
      </Reveal>
      <div className="mx-auto mt-10 max-w-lg text-foreground/80">
        <Signature text={profile.name} color="currentColor" duration={1.8} />
      </div>
      <ArtCell side="left" piece={art.outro?.left} />
      <ArtCell side="right" piece={art.outro?.right} />
    </section>
  );
}
