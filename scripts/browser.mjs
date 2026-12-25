// Opens a site in headless Chrome for a scripted check, drawing on the GPU.
//
//   import { chromium } from "playwright-core";
//   import { openSite } from "<repo>/scripts/browser.mjs";
//   const { page, url, close } = await openSite(chromium, "frontend");
//   await page.goto(url + "/jumanji/");
//   await close();
//
// Headless Chrome renders WebGL on the CPU unless told otherwise, which takes
// about six cores for Jumanji. The server gets a free port and stops with the
// script, and only this machine can be reached, so a check never joins the
// public island. Playwright isn't a dependency here, so pass yours in.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const gpu = process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] : [];
const local = (url) => ["localhost", "127.0.0.1"].includes(new URL(url).hostname);

// The newest headless shell Playwright has already downloaded, if any.
function cachedShell() {
  const cache = join(homedir(), "Library/Caches/ms-playwright");
  if (!existsSync(cache)) return;
  const build = (name) => Number(name.split("-")[1]);
  const shells = readdirSync(cache).filter((n) => n.startsWith("chromium_headless_shell-")).sort((a, b) => build(b) - build(a));
  for (const shell of shells)
    for (const dir of readdirSync(join(cache, shell))) {
      const path = join(cache, shell, dir, "chrome-headless-shell");
      if (existsSync(path)) return path;
    }
}

async function freePort() {
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const { port } = probe.address();
  await new Promise((done) => probe.close(done));
  return port;
}

// built: serve the last `vite build` instead of the dev server.
// page: options for the new page, such as viewport.
export async function openSite(chromium, project, { built = false, page: pageOptions } = {}) {
  const port = await freePort();
  const url = "http://localhost:" + port;
  const vite = join(root, project, "node_modules", "vite");
  const args = [join(vite, "bin", "vite.js"), ...(built ? ["preview"] : []), "--port", String(port), "--strictPort"];
  // Vite 8 otherwise refuses a second server while `npm run dev` is open.
  if (parseInt(JSON.parse(readFileSync(join(vite, "package.json"))).version) >= 8) args.push("--bypass-lock");
  const server = spawn(process.execPath, args, { cwd: join(root, project), stdio: ["ignore", "ignore", "pipe"] });
  let log = "";
  server.stderr.on("data", (text) => { log = (log + text).slice(-2000); });
  // Vite can wait forever on open connections when asked to stop politely.
  const stop = () => server.kill("SIGKILL");
  const quit = () => process.exit(1);
  process.once("exit", stop);
  process.once("SIGINT", quit);
  process.once("SIGTERM", quit);
  let browser;
  const close = async () => {
    await browser?.close();
    stop();
    process.off("exit", stop);
    process.off("SIGINT", quit);
    process.off("SIGTERM", quit);
  };
  try {
    for (let i = 0; ; i++) {
      if (server.exitCode !== null || i === 100) throw Error("Vite did not start for " + project + "\n" + log);
      if (await fetch(url).then(() => true, () => false)) break;
      await new Promise((done) => setTimeout(done, 100));
    }
    browser = await chromium.launch({ executablePath: cachedShell(), args: gpu });
    const page = await browser.newPage(pageOptions);
    await page.route((to) => to.protocol.startsWith("http") && !local(to), (route) => route.abort());
    await page.routeWebSocket((to) => !local(to), (socket) => socket.close());
    return { page, url, close };
  } catch (error) {
    await close();
    throw error;
  }
}
