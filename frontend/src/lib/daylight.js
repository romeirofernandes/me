/** Mornings are day, evenings are sunset, nights are night. */
export function themeForHour(hour) {
  if (hour >= 6 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  return "night";
}
