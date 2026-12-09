import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** The pixel wordmark. Letters lift one after another on hover. */
export function Wordmark({ size = "md", className }) {
  const text = "romeiro's blog";
  return (
    <Link
      to="/"
      aria-label="romeiro's blog, home"
      className={cn(
        "group inline-flex font-pixel leading-none text-accent uppercase select-none",
        size === "md" ? "text-[1.75rem] tracking-[0.02em] sm:text-[2rem]" : "text-sm tracking-[0.08em]",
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
