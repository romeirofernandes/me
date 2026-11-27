const CACHE_TTL = 24 * 60 * 60 * 1000;
const requests = new Map();

async function loadContributions(username, year) {
  const cacheKey = `gh_contributions:${username}:${year}`;
  let cached;
  try {
    cached = JSON.parse(localStorage.getItem(cacheKey));
  } catch {
    // Storage can be blocked or contain an older, invalid entry.
  }

  const fallback = Array.isArray(cached?.data?.contributions) ? cached.data : null;
  if (fallback && Date.now() - cached.timestamp < CACHE_TTL) return fallback;

  let data;
  try {
    const url = new URL(`/v4/${encodeURIComponent(username)}`, "https://github-contributions-api.jogruber.de");
    url.searchParams.append("y", String(year - 1));
    url.searchParams.append("y", String(year));
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return fallback;
    const json = await response.json();
    if (!Array.isArray(json.contributions)) return fallback;
    data = {
      contributions: json.contributions,
      total: json.total?.[year] ?? 0,
      year,
    };
  } catch {
    return fallback;
  }

  try {
    localStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }));
  } catch {
    // The fetched data can still be displayed.
  }
  return data;
}

export function fetchGitHubContributions(username) {
  const year = new Date().getFullYear();
  const requestKey = `${username}:${year}`;
  if (!requests.has(requestKey)) {
    requests.set(requestKey, loadContributions(username, year).finally(() => {
      requests.delete(requestKey);
    }));
  }
  return requests.get(requestKey);
}

export function getContributionWeeks(contributions, weekCount, today = new Date()) {
  const entries = new Map(contributions.map((entry) => [entry.date, entry]));
  const first = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  first.setDate(first.getDate() - first.getDay() - (weekCount - 1) * 7);
  const counts = new Map();

  const weeks = Array.from({ length: weekCount }, (_, week) => ({
    bin: week,
    bins: Array.from({ length: 7 }, (_, day) => {
      const date = new Date(first.getFullYear(), first.getMonth(), first.getDate() + week * 7 + day);
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const dayOfMonth = String(date.getDate()).padStart(2, "0");
      const entry = date <= today && entries.get(`${date.getFullYear()}-${month}-${dayOfMonth}`);
      if (entry) counts.set(date, entry.count);
      return { bin: day, count: entry?.level ?? 0, date, hidden: !entry };
    }),
  }));

  return {
    weeks,
    formatLabel: (_, date) => {
      const count = counts.get(date) ?? 0;
      return `${count} ${count === 1 ? "contribution" : "contributions"}`;
    },
  };
}
