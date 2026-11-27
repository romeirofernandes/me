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
        // The hover pill is a mouse affordance: on touch screens a tap counts
        // as a hover and the pill would get stuck, so it only shows for a fine
        // pointer. Its height tracks the row (two-line rows on phones).
        pillClassName="hidden rounded-xl bg-foreground/[0.045] dark:bg-foreground/[0.06] [@media(hover:hover)_and_(pointer:fine)]:block"
        pillContainerClassName="bottom-auto! h-[66px] sm:h-[52px]"
      >
        {children}
      </SharedLayoutBg>
    </Reveal.Group>
  );
}
