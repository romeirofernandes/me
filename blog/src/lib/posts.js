import index from "virtual:posts";

// Every post, newest first, with the metadata plugins/posts.js read at build time.
export const posts = index;

const modules = import.meta.glob("../../posts/*.mdx");
const loaders = Object.fromEntries(
  Object.entries(modules).map(([file, load]) => [file.split("/").pop().replace(/\.mdx$/, ""), load]),
);

export const getPost = (slug) => posts.find((post) => post.slug === slug) ?? null;

// 01 is the first post ever written, so numbers never shift when a new one lands
export const numberAt = (list, index) => String(list.length - index).padStart(2, "0");

export const loadPost = (slug) => loaders[slug]?.().then((mod) => mod.default);

/** The post before and after this one, in reading order (oldest to newest). */
export function neighbours(slug) {
  const i = posts.findIndex((post) => post.slug === slug);
  return { older: posts[i + 1] ?? null, newer: i > 0 ? posts[i - 1] : null };
}

export function byYear(list = posts) {
  const years = new Map();
  for (const post of list) {
    const year = post.date.slice(0, 4);
    if (!years.has(year)) years.set(year, []);
    years.get(year).push(post);
  }
  return [...years];
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** 2026-07-16 -> "16 jul" or, with year, "16 jul 2026" */
export function formatDate(date, { year = false } = {}) {
  const [y, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}${year ? ` ${y}` : ""}`;
}

/** 3120 -> "3.1k", 1234567 -> "1.2m" */
export function compact(n) {
  const short = (value, unit) => `${value.toFixed(1).replace(/\.0$/, "")}${unit}`;
  if (n >= 999_950) return short(n / 1_000_000, "m");
  if (n >= 1000) return short(n / 1000, "k");
  return String(n);
}
