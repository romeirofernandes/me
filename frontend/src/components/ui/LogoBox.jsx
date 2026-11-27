import { cn } from "@/lib/utils";

/**
 * A company logo finished like an <IconBox>: the logo fills the square, then
 * a 2px band in the brand colour, a hairline highlight inside it and a soft
 * gloss across the top sit over it.
 */
export function LogoBox({ src, tone = "var(--btn-offset)", padded = false, className }) {
  return (
    <span
      className={cn("relative block size-8 shrink-0 overflow-hidden rounded-md bg-white shadow-md shadow-black/15", className)}
      style={{ "--logo-tone": tone }}
    >
      <img
        src={src}
        alt=""
        width={32}
        height={32}
        loading="lazy"
        decoding="async"
        className={cn("size-full object-contain", padded && "p-[3px]")}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-md bg-linear-to-b from-white/30 via-white/0 to-black/10 ring-1 ring-inset ring-white/40 ring-offset-2 ring-offset-(--logo-tone)"
      />
    </span>
  );
}
