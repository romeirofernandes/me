const KEY = "romeiro.visitor";

// The browser's place in the running total, fetched once and then remembered.
export async function visitorNumber() {
  try {
    const saved = Number(localStorage.getItem(KEY));
    if (Number.isInteger(saved) && saved > 0) return saved;
  } catch { /* storage blocked: ask the server, which recognises a recent visit */ }
  const url = new URL("/api/visitors", import.meta.env.VITE_MAVERICK_SERVER || location.origin);
  const res = await fetch(url, { method: "POST" });
  if (!res.ok) return null;
  const { number } = await res.json();
  if (!Number.isInteger(number) || number < 1) return null;
  try { localStorage.setItem(KEY, String(number)); } catch { /* session only */ }
  return number;
}

export function ordinal(n) {
  const tail = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th";
  return n.toLocaleString("en-US") + tail;
}
