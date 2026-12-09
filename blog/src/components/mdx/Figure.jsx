import { m } from "motion/react";
import { useLightbox } from "./lightbox-context";
import { cn } from "@/lib/utils";

const SIZES = { sm: "max-w-xs", md: "max-w-md", lg: "max-w-full" };

/** A numbered figure. Click to open it full screen. */
export function Figure({ src, alt = "", caption, size = "lg", n, className }) {
  const open = useLightbox();
  return (
    <figure className={cn("group/figure mx-auto !mt-10 mb-10 w-full", SIZES[size], className)}>
      <button
        type="button"
        onClick={() => open({ src, alt, caption })}
        className="block w-full cursor-zoom-in rounded-md border border-line bg-paper p-1.5 transition-[border-color,transform] duration-300 ease-(--ease-out) hover:border-accent-line active:scale-[0.995]"
        aria-label={`open ${alt || "image"} full screen`}
      >
        <m.img
          layoutId={`figure-${src}`}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="w-full rounded-[4px]"
        />
      </button>
      {(n || caption) && (
        <figcaption className="mt-2.5 flex items-baseline gap-3 px-1 text-[0.9rem] leading-snug text-muted">
          {n && <span className="label shrink-0 text-accent">fig.{n}</span>}
          {caption && <span>{caption}</span>}
        </figcaption>
      )}
    </figure>
  );
}

/** Figures side by side. */
export function Gallery({ caption, children }) {
  return (
    <div className="!mt-10 mb-10">
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 [&_figure]:!my-0">{children}</div>
      {caption && <p className="mt-2.5 px-1 text-center text-[0.9rem] text-muted">{caption}</p>}
    </div>
  );
}

export function Video({ src, poster, caption, n }) {
  return (
    <figure className="!mt-10 mb-10">
      <div className="rounded-md border border-line bg-paper p-1.5">
        <video src={src} poster={poster} controls playsInline preload="metadata" className="w-full rounded-[4px] bg-ink" />
      </div>
      {(n || caption) && (
        <figcaption className="mt-2.5 flex items-baseline gap-3 px-1 text-[0.9rem] text-muted">
          {n && <span className="label shrink-0 text-accent">fig.{n}</span>}
          {caption && <span>{caption}</span>}
        </figcaption>
      )}
    </figure>
  );
}
