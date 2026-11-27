import { cn } from "@/lib/utils";

/**
 * A company logo framed like an <IconBox>: soft drop shadow, a thin inset
 * highlight and a gloss that catches the light at the top.
 */
export function LogoBox({ src, className }) {
  return (
    <span className={cn("relative block size-8 shrink-0 overflow-hidden rounded-md bg-white shadow-md shadow-black/15 ring-1 ring-black/10 dark:ring-white/10", className)}>
      <img src={src} alt="" width={32} height={32} loading="lazy" decoding="async" className="size-full object-contain" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-md bg-linear-to-b from-white/30 via-white/0 to-black/10 ring-1 ring-inset ring-white/50"
      />
    </span>
  );
}
