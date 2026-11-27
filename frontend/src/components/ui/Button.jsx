import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

// The gradient + inset ring button is lifted from manuarora.in.
export const buttonVariants = cva(
  "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap font-medium outline-offset-2 transition-[transform,box-shadow,filter,background-color,color] duration-150 ease-out-strong active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 aria-disabled:cursor-wait aria-disabled:opacity-75 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Same recipe as <IconBox>: gradient fill, a 2px band of the base
        // colour at the edge and a hairline highlight just inside it.
        primary:
          "bg-linear-to-b from-primary-soft to-primary-strong text-primary-foreground shadow-md shadow-primary/25 ring-1 ring-inset ring-white/30 ring-offset-2 ring-offset-primary [text-shadow:0_1px_1px_rgb(0_0_0/0.2)] hover:brightness-[1.06]",
        secondary:
          "bg-linear-to-b from-(--btn-from) to-(--btn-to) text-foreground shadow-sm shadow-black/10 ring-1 ring-inset ring-(--btn-ring) ring-offset-2 ring-offset-(--btn-offset) hover:brightness-[1.03] dark:hover:brightness-110",
        ghost:
          "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
      },
      size: {
        sm: "h-8 rounded-md px-3 text-[13px]",
        md: "h-9 rounded-lg px-4 text-sm",
        icon: "size-9 rounded-lg",
        "icon-sm": "size-8 rounded-md",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({ as: Component = "button", variant, size, className, sound = "interaction.tap", ...props }) {
  const typeProps = Component === "button" ? { type: props.type ?? "button" } : {};
  return (
    <Component
      data-sound={sound || undefined}
      className={cn(buttonVariants({ variant, size }), className)}
      {...typeProps}
      {...props}
    />
  );
}
