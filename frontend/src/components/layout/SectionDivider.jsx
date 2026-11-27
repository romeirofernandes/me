/** A thin striped band between sections, bounded by full-bleed hairlines. */
export function SectionDivider() {
  return <div aria-hidden="true" className="screen-line-top screen-line-bottom h-6 diagonal-stripes opacity-70" />;
}
