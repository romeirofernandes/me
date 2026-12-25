// Keeps the page's light in step with the local time of day: the theme on the
// root element, the browser's theme colour, and a callback on every check.
// Re-checks on every minute boundary, and whenever the tab comes back.

import { themeForHour } from "../src/lib/daylight.js";

/** onLight(light) runs on every check with "day", "sunset" or "night" */
export function followDaylight(onLight) {
  // Use local wall time, including when a sleeping tab returns in a different time zone.
  let clockTimer;
  function syncDaylight() {
    clearTimeout(clockTimer);
    const now = new Date();
    const light = themeForHour(now.getHours());
    document.documentElement.dataset.theme = light;
    const sky = getComputedStyle(document.documentElement).getPropertyValue("--sky").trim();
    document.querySelector('meta[name="theme-color"]').content = sky;
    onLight(light);
    clockTimer = setTimeout(syncDaylight, 60000 - now.getSeconds() * 1000 - now.getMilliseconds());
  }
  syncDaylight();
  window.addEventListener("pageshow", syncDaylight);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) syncDaylight();
  });
}
