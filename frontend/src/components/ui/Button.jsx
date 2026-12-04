import { cn } from "@/lib/utils";
import { buttonVariants } from "./button-variants";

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
