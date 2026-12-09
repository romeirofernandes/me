import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** The pixel wordmark. Letters lift one after another on hover. */
export function Wordmark({ size = "lg", className }) {
  const text = "romeiro's blog";
  return (
    <Link
      to="/"
      data-plain
      aria-label="romeiro's blog, home"
      className={cn(
        "group inline-flex font-pixel uppercase leading-none text-accent select-none",
        size === "lg" ? "text-[clamp(2.25rem,7vw,4.5rem)] tracking-[0.02em]" : "text-sm tracking-[0.08em]",
        className,
      )}
    >
      {[...text].map((char, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="inline-block whitespace-pre transition-transform duration-300 ease-(--ease-out) group-hover:-translate-y-[0.08em]"
          style={{ transitionDelay: `${i * 18}ms` }}
        >
          {char}
        </span>
      ))}
    </Link>
  );
}
