import path from "node:path";
import { createHash } from "node:crypto";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@mdx-js/rollup";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import { posts } from "./plugins/posts.js";
import { figureNumbers } from "./plugins/figure-numbers.js";

// Firebase's web config is public by design, but it is assembled here so client
// code never reads secret-looking env names. The admin password only ever
// reaches the bundle as a hash.
function buildTimeConfig(mode) {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  const firebase = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
    databaseURL: env.VITE_FIREBASE_DATABASE_URL,
  };
  const password = env.VITE_ADMIN_PASSWORD;
  return {
    __FIREBASE_CONFIG__: JSON.stringify(firebase),
    __ADMIN_HASH__: JSON.stringify(password ? createHash("sha256").update(password).digest("hex") : ""),
  };
}

// The two fonts every page uses start downloading with the html, rather than
// once the css has been fetched and read.
function preloadFonts() {
  return {
    name: "preload-fonts",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        if (!ctx.bundle) return [];
        return Object.keys(ctx.bundle)
          .filter((f) => /(departure-mono-latin-400-normal|newsreader-latin-opsz-normal)-[\w-]+\.woff2$/.test(f))
          .map((f) => ({ tag: "link", attrs: { rel: "preload", as: "font", type: "font/woff2", href: `/${f}`, crossorigin: "" }, injectTo: "head-prepend" }));
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  define: buildTimeConfig(mode),
  plugins: [
    posts({ dir: "posts" }),
    {
      enforce: "pre",
      ...mdx({
        providerImportSource: "@mdx-js/react",
        remarkPlugins: [remarkFrontmatter, remarkGfm, figureNumbers],
        rehypePlugins: [rehypeSlug],
      }),
    },
    react({ include: /\.(jsx|js|mdx)$/ }),
    preloadFonts(),
    tailwindcss(),
  ],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
}));
