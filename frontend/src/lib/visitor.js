const KEY = "romeiro.visitor";
const api = () => new URL("/api/visitors", import.meta.env.VITE_MAVERICK_SERVER || location.origin);
const count = (n) => Number.isInteger(n) && n > 0;

// The browser's place in the running total, fetched once and then remembered,
// alongside the total itself, which is always asked for fresh.
export async function visitorNumber() {
  let saved = null;
  try {
    const n = Number(localStorage.getItem(KEY));
    if (count(n)) saved = n;
  } catch { /* storage blocked: ask the server, which recognises a recent visit */ }
  if (saved) {
    let total;
    try {
      const res = await fetch(api());
      if (res.ok) total = (await res.json())?.total;
    } catch { /* The saved number is still available offline. */ }
    return { number: saved, total: count(total) ? Math.max(total, saved) : null };
  }
  const res = await fetch(api(), { method: "POST" });
  if (!res.ok) return null;
  const { number, total } = await res.json();
  if (!count(number)) return null;
  try { localStorage.setItem(KEY, String(number)); } catch { /* session only */ }
  return { number, total: count(total) ? Math.max(total, number) : null };
}

export function ordinal(n) {
  const tail = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th";
  return n.toLocaleString("en-US") + tail;
}
