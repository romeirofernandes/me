import { cn } from "@/lib/utils";

export function Subheading({ className, children, ...props }) {
  return (
    <p
      className={cn("font-mono text-xs uppercase tracking-[0.08em] text-faint-foreground", className)}
      {...props}
    >
      {children}
    </p>
  );
}
