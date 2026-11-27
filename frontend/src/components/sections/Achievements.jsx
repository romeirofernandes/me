import { useCallback, useState } from "react";
import { motion as Motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Award01Icon, ChampionIcon, Medal01Icon, Medal02Icon, StarIcon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { achievements } from "@/content/achievements";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { ExpandableRow } from "@/components/ui/ExpandableRow";
import { IconBox } from "@/components/ui/IconBox";
import { Reveal } from "@/components/ui/Reveal";
import { EASE_OUT } from "@/lib/motion";

const TIER_ICON = {
  gold: ChampionIcon,
  silver: Medal01Icon,
  bronze: Medal02Icon,
  emerald: Award01Icon,
  blue: StarIcon,
};

function Win({ win, onZoom }) {
  const reduced = useReducedMotion();
  return (
    <>
      <p className="font-mono text-xs text-faint-foreground">
        <span className="text-primary">{win.place}</span>
        <span aria-hidden="true"> · </span>
        {win.date}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Built <span className="font-medium text-foreground">{win.project}</span>: {win.summary}
      </p>
      <button
        type="button"
        onClick={() => onZoom(win)}
        data-sound={null}
        className="group mt-4 block w-full cursor-zoom-in overflow-hidden rounded-xl text-left"
        aria-label={`View photo from ${win.name}`}
      >
        <Motion.span
          className="relative block overflow-hidden rounded-xl shadow-md shadow-black/10"
          initial={reduced ? false : { clipPath: "inset(0% 0% 100% 0% round 12px)", scale: 1.04, filter: "blur(6px)" }}
          animate={{ clipPath: "inset(0% 0% 0% 0% round 12px)", scale: 1, filter: "blur(0px)" }}
          transition={{ duration: 0.6, ease: EASE_OUT, delay: 0.05 }}
        >
          <img
            src={win.thumbnail ?? win.image}
            alt=""
            width={672}
            height={320}
            loading="lazy"
            decoding="async"
            className="max-h-72 w-full object-cover transition-transform duration-500 ease-out-strong group-hover:scale-[1.02]"
          />
          <span className="pointer-events-none absolute inset-0 rounded-xl outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10" />
        </Motion.span>
      </button>
      <div className="mt-4 grid gap-1 text-[13px] text-muted-foreground">
        <p>
          <span className="text-faint-foreground">Teammates: </span>
          {win.team}
        </p>
        <p>{win.note}</p>
      </div>
    </>
  );
}

export function Achievements() {
  const [open, setOpen] = useState(achievements[0].id);
  const [zoomed, setZoomed] = useState(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const closeZoom = useCallback(() => setZoomOpen(false), []);
  const zoom = useCallback((win) => {
    setZoomed(win);
    setZoomOpen(true);
  }, []);

  return (
    <Section id="achievements" label="Hackathons" title="6x Hackathon Winner.">
      <Reveal.Group as="ul" stagger={0.05} className="flex flex-col gap-1">
        {achievements.map((win) => (
          <Reveal.Item as="li" key={win.id}>
            <ExpandableRow
              open={open === win.id}
              onToggle={() => setOpen((current) => (current === win.id ? null : win.id))}
              leading={
                <IconBox tone={win.tier}>
                  <HugeiconsIcon icon={TIER_ICON[win.tier]} size={16} strokeWidth={2} />
                </IconBox>
              }
              title={win.name}
              meta={win.place}
              trailing={win.date}
            >
              <Win win={win} onZoom={zoom} />
            </ExpandableRow>
          </Reveal.Item>
        ))}
      </Reveal.Group>

      <Dialog open={zoomOpen} onClose={closeZoom} label={zoomed?.name ?? "Photo"} className="max-w-4xl overflow-hidden bg-transparent shadow-none ring-0">
        {zoomed && (
          <>
            <img src={zoomed.image} alt={zoomed.name} className="max-h-[85vh] w-full rounded-2xl object-contain" />
            <Button
              variant="secondary"
              size="icon-sm"
              onClick={closeZoom}
              aria-label="Close"
              sound={null}
              className="absolute top-3 right-3"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={16} />
            </Button>
          </>
        )}
      </Dialog>
    </Section>
  );
}
