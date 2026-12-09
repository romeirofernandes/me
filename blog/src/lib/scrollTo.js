// Glide to a heading instead of jumping, and keep the address bar in step.
export function scrollToHeading(event, id) {
  const el = document.getElementById(id);
  if (!el) return;
  event.preventDefault();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  history.replaceState(history.state, "", `#${id}`);
}
