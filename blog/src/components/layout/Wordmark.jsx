import { Link } from "react-router-dom";

/** The pixel wordmark. Letters lift one after another on hover. */
export function Wordmark() {
  const text = "romeiro's blog";
  return (
    <Link
      to="/"
      aria-label="romeiro's blog, home"
      className="group inline-flex font-pixel text-accent uppercase select-none text-[1.75rem] tracking-[0.02em] sm:text-[2rem]"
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
