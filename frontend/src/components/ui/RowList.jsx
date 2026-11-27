import { SharedLayoutBg } from "@/vendor/beui/shared-layout-bg";
import { Reveal } from "@/components/ui/Reveal";

/**
 * A list of <ExpandableRow>s. The hover background glides between rows
 * (beui.dev shared layout background) and the rows blur in on scroll.
 */
export function RowList({ stagger = 0.05, children }) {
  return (
    <Reveal.Group stagger={stagger}>
      <SharedLayoutBg
        as="ul"
        inset={10}
        className="gap-1"
        pillClassName="rounded-xl bg-foreground/[0.045] dark:bg-foreground/[0.06]"
        pillContainerClassName="bottom-auto! h-[52px]"
      >
        {children}
      </SharedLayoutBg>
    </Reveal.Group>
  );
}
