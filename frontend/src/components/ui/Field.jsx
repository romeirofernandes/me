import { cn } from "@/lib/utils";

const FIELD =
  "w-full rounded-lg bg-surface px-3 py-2 text-sm text-foreground shadow-card outline-none transition-[box-shadow] duration-150 ease-out placeholder:text-faint-foreground focus-visible:shadow-[0_0_0_1px_var(--primary),0_0_0_4px_var(--primary-tint)] read-only:opacity-70";

export function Input({ className, ...props }) {
  return <input className={cn(FIELD, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }) {
  return <textarea className={cn(FIELD, "min-h-28 resize-y", className)} {...props} />;
}

export function Label({ className, ...props }) {
  return <label className={cn("text-[13px] font-medium text-muted-foreground", className)} {...props} />;
}
