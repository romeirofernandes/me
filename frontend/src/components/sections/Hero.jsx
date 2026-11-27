import { lazy, Suspense, useCallback, useState } from "react";
import { motion as Motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  Download01Icon,
  File02Icon,
  GithubIcon,
  LinkedinIcon,
  Location01Icon,
  Mail01Icon,
  NewTwitterIcon,
  QuillWrite01Icon,
} from "@hugeicons/core-free-icons";
import { profile, socials } from "@/content/profile";
import { BlurText } from "@/components/ui/BlurText";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { LocalTime } from "@/components/ui/LocalTime";
import { EASE_OUT, SPRING_SOFT, blurIn } from "@/lib/motion";

const PdfViewer = lazy(() => import("@/components/ui/PdfViewer"));

const SOCIAL_ICONS = {
  github: GithubIcon,
  x: NewTwitterIcon,
  linkedin: LinkedinIcon,
  blog: QuillWrite01Icon,
  mail: Mail01Icon,
};

function Intro({ delay, children, className }) {
  const reduced = useReducedMotion();
  return (
    <Motion.div
      className={className}
      initial="hidden"
      animate="visible"
      variants={blurIn(reduced)}
      transition={{ duration: 0.7, ease: EASE_OUT, delay }}
    >
      {children}
    </Motion.div>
  );
}

export function Hero() {
  const reduced = useReducedMotion();
  const [resumeOpen, setResumeOpen] = useState(false);
  const closeResume = useCallback(() => setResumeOpen(false), []);

  return (
    <section id="about" className="px-4 pt-[calc(var(--sky-hero)-2.5rem)] pb-12">
      <Motion.div
        // Same glossy recipe as the icon boxes: whitish on the light themes,
        // near-black at night.
        className="relative w-fit rounded-[14px] bg-linear-to-b from-white to-neutral-200 p-1.5 shadow-lg shadow-black/15 ring-1 ring-inset ring-white ring-offset-2 ring-offset-neutral-200 [perspective:800px] dark:from-neutral-700 dark:to-neutral-950 dark:shadow-black/50 dark:ring-white/15 dark:ring-offset-neutral-900"
        initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotateX: 40, rotateY: 30, filter: "blur(8px)" }}
        animate={{ opacity: 1, scale: 1, rotateX: 0, rotateY: 0, filter: "blur(0px)" }}
        transition={{ ...SPRING_SOFT, delay: 0.1 }}
      >
        <img
          src={profile.avatar}
          alt={profile.name}
          width={72}
          height={72}
          className="size-16 rounded-lg sm:size-[4.5rem]"
          fetchPriority="high"
        />
        {/* Gloss over the photo so it sits inside the frame like glass. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-lg bg-linear-to-b from-white/20 via-white/0 to-black/10 ring-1 ring-inset ring-white/20"
        />
      </Motion.div>

      <h1 id="hero-name" className="mt-5 text-[2.125rem] leading-[1.05] font-semibold tracking-tight sm:text-5xl">
        <BlurText text={profile.name} delay={0.25} />
      </h1>

      <Intro delay={0.5} className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-xs text-muted-foreground">
        <span>{profile.role}</span>
        <span aria-hidden="true" className="size-1 rounded-full bg-line-strong" />
        <span className="inline-flex items-center gap-1">
          <HugeiconsIcon icon={Location01Icon} size={13} />
          {profile.location}
        </span>
      </Intro>

      <Intro delay={0.6} className="mt-3 font-mono text-xs">
        <LocalTime timeZone={profile.timeZone} />
      </Intro>

      <Intro delay={0.7} className="mt-7 space-y-4 text-[15px] leading-relaxed text-muted-foreground sm:text-base">
        {profile.bio.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <p className="font-display text-foreground italic">{profile.tagline}</p>
      </Intro>

      <Intro delay={0.82} className="mt-8 flex flex-wrap items-center gap-2.5">
        <Button onClick={() => setResumeOpen(true)} sound={null}>
          <HugeiconsIcon icon={File02Icon} size={16} />
          View resume
        </Button>
        <Button as="a" href="#contact" variant="secondary" sound="navigation.forward">
          Say hi
        </Button>
        <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-line-strong sm:block" />
        <ul className="flex items-center gap-1">
          {socials.map((social) => (
            <li key={social.id}>
              <Button
                as="a"
                href={social.href}
                target={social.id === "mail" ? undefined : "_blank"}
                rel="noopener noreferrer"
                variant="ghost"
                size="icon"
                aria-label={social.label}
              >
                <HugeiconsIcon icon={SOCIAL_ICONS[social.id]} size={18} />
              </Button>
            </li>
          ))}
        </ul>
      </Intro>

      <Dialog open={resumeOpen} onClose={closeResume} label="Resume" className="max-w-3xl">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 rounded-t-2xl bg-surface/95 px-4 py-3 screen-line-bottom [&::after]:left-0 [&::after]:w-full">
          <p className="font-mono text-xs text-muted-foreground">RomeiroFernandes_Resume.pdf</p>
          <div className="flex items-center gap-1.5">
            <Button as="a" href={profile.resume} download variant="secondary" size="sm">
              <HugeiconsIcon icon={Download01Icon} size={14} />
              Download
            </Button>
            <Button variant="ghost" size="icon-sm" onClick={closeResume} aria-label="Close" sound={null}>
              <HugeiconsIcon icon={Cancel01Icon} size={16} />
            </Button>
          </div>
        </div>
        <div className="p-3 sm:p-5">
          <Suspense fallback={<p role="status" className="py-16 text-center text-sm text-muted-foreground">Loading resume…</p>}>
            <PdfViewer url={profile.resume} />
          </Suspense>
        </div>
      </Dialog>
    </section>
  );
}
