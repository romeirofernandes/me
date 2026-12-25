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
  let root, dev, index;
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
      index = load();
      return `export default ${JSON.stringify(index)};`;
    },
    generateBundle: {
      order: "post",
      handler(_, bundle) {
        const html = bundle["index.html"].source;
        for (const post of index) {
          this.emitFile({
            type: "asset",
            fileName: `blogs/${post.slug}/index.html`,
            source: postHtml(html, post),
          });
        }
      },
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

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function postHtml(html, { slug, title, description }) {
  const values = {
    description,
    "og:title": title,
    "og:description": description,
    "og:type": "article",
    "og:url": `https://blog.romeiro.dev/blogs/${encodeURIComponent(slug)}`,
  };
  return html
    .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(title)} · romeiro's blog</title>`)
    .replace(/<meta (name|property)="(description|og:[^"]+)" content="([^"]*)"/g, (tag, attr, key, original) => {
      if (!(key in values)) return tag;
      const home = key === "description" ? ` data-home="${original}"` : "";
      return `<meta ${attr}="${key}" content="${escapeHtml(values[key])}"${home}`;
    });
}
