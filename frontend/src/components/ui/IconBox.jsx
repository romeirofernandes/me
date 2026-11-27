import { cn } from "@/lib/utils";

const TONES = {
  blue: "from-primary-soft to-primary-strong ring-offset-primary",
  gold: "from-amber-300 to-amber-500 ring-offset-amber-400",
  silver: "from-slate-300 to-slate-500 ring-offset-slate-400",
  bronze: "from-orange-400 to-orange-600 ring-offset-orange-500",
  emerald: "from-emerald-400 to-emerald-600 ring-offset-emerald-500",
  neutral: "from-neutral-600 to-neutral-900 ring-offset-neutral-800",
};

/** The little glossy square from manuarora.in that holds an icon. */
export function IconBox({ tone = "blue", className, children }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-md bg-linear-to-b text-white shadow-md ring-1 ring-inset ring-white/25 ring-offset-2 [&_svg]:drop-shadow-[0_1px_2px_rgb(0_0_0/0.35)]",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
