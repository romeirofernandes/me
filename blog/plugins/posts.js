import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";

// Reads every post once at build time and serves the index as `virtual:posts`,
// so the home page never has to download a post just to list it.
const ID = "virtual:posts";
const RESOLVED = "\0" + ID;
const WORDS_PER_MINUTE = 220;

export function posts({ dir }) {
  let root, dev;
  const postsDir = () => path.resolve(root, dir);

  function load() {
    return fs
      .readdirSync(postsDir())
      .filter((file) => file.endsWith(".mdx"))
      .map((file) => read(path.join(postsDir(), file)))
      .filter((post) => dev || !post.draft)
      .sort((a, b) => b.date.localeCompare(a.date));
  }

  return {
    name: "posts",
    configResolved(config) {
      root = config.root;
      dev = config.command === "serve";
    },
    resolveId: (id) => (id === ID ? RESOLVED : null),
    load(id) {
      if (id !== RESOLVED) return null;
      for (const file of fs.readdirSync(postsDir())) this.addWatchFile(path.join(postsDir(), file));
      return `export default ${JSON.stringify(load())};`;
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(postsDir())) return;
      const mod = server.moduleGraph.getModuleById(RESOLVED);
      if (mod) server.moduleGraph.invalidateModule(mod);
    },
  };
}

function read(file) {
  const slug = path.basename(file, ".mdx");
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  for (const key of ["title", "description", "date"]) {
    if (!data[key]) throw new Error(`posts/${slug}.mdx is missing "${key}" in its frontmatter`);
  }
  const date = data.date instanceof Date ? data.date.toISOString().slice(0, 10) : String(data.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`posts/${slug}.mdx: date must be YYYY-MM-DD`);

  const prose = stripMarkup(content);
  const words = prose.split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title: data.title,
    description: data.description,
    date,
    draft: Boolean(data.draft),
    words,
    minutes: Math.max(1, Math.round(words / WORDS_PER_MINUTE)),
    figures: (content.match(/<(Figure|Video)\b/g) || []).length,
    headings: headings(content),
  };
}

// The ## headings, slugged the same way rehype-slug slugs them on the page.
function headings(content) {
  const slugger = new GithubSlugger();
  return content
    .replace(/```[\s\S]*?```/g, "")
    .split("\n")
    .filter((line) => /^##\s/.test(line))
    .map((line) => {
      const text = line.replace(/^##\s+/, "").replace(/[*_`]/g, "").trim();
      return { id: slugger.slug(text), text };
    });
}

function stripMarkup(content) {
  return content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`|-]/g, " ");
}
