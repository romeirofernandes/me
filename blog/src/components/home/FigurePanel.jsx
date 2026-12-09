import { cn } from "@/lib/utils";

/** The framed drafting panel a figure sits in, with its sheet labels. */
export function FigurePanel({ number, title, note, className, children }) {
  return (
    <figure
      className={cn(
        "relative rounded-sm bg-surface/70 px-8 py-6 sm:px-10 sm:py-8 [background-image:linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)] [background-size:24px_24px] [background-position:-1px_-1px]",
        className,
      )}
    >
      <span className="label absolute top-4 left-3 text-faint [writing-mode:vertical-rl] rotate-180">
        fig.{number}
      </span>
      <span className="label absolute top-4 right-3 text-faint [writing-mode:vertical-rl]">[ {title} ]</span>
      {note && <span className="label absolute max-sm:hidden right-3 bottom-4 text-faint [writing-mode:vertical-rl]">{note}</span>}
      {children}
    </figure>
  );
}
