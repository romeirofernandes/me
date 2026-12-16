// The dialog that opens over the flight: a station's pages (photo, logo, title, text, tags
// and a link) with arrows and dots to page through them, remembering the page per station.
// openPanel / closePanel / element are also lent to the multiplayer room view.

import { buttonVariants } from "../src/components/ui/button-variants.js";

const $ = (id) => document.getElementById(id);

export function createPanel({ panel, world, beforeOpen, collapseMap, afterClose }) {
  function openPanel(title, eyebrow = "") {
    beforeOpen();
    panel.classList.remove("lobby", "record-panel");
    $("panel-title").textContent = title;
    $("panel-eyebrow").textContent = eyebrow;
    $("panel-eyebrow").hidden = !eyebrow;
    $("panel-body").replaceChildren();
    collapseMap();
    $("panel-body").scrollTop = 0;
    if (!panel.open) panel.showModal();
  }
  function closePanel() {
    panel.close();
  }
  panel.addEventListener("close", () => {
    afterClose();
    if (!panel.open) world.focus({ preventScroll: true });
  });
  // A backdrop click targets the dialog itself. Keep drags from inside safe.
  let outside = false;
  panel.onpointerdown = (event) => { outside = event.target === panel; };
  panel.onclick = (event) => {
    if (outside && event.target === panel) closePanel();
    outside = false;
  };
  function element(tag, text, parent, variant = "secondary") {
    const el = document.createElement(tag);
    if (tag === "button" || tag === "a") el.className = buttonVariants({ variant, size: "md" });
    el.textContent = text;
    parent.append(el);
    return el;
  }
  const pageByStation = new Map();
  function listen(station) {
    openPanel(station.name, station.band);
    const root = $("panel-body"),
      pages = station.pages;
    const page = element("article", "", root);
    page.className = "page";
    const nav = element("div", "", root);
    nav.className = "pages";
    nav.hidden = pages.length < 2;
    const prev = element("button", "←", nav),
      dots = element("div", "", nav),
      next = element("button", "→", nav);
    prev.setAttribute("aria-label", "Previous");
    next.setAttribute("aria-label", "Next");
    dots.className = "dots";
    const marks = pages.map((p, i) => {
      const dot = document.createElement("button");
      dot.setAttribute("aria-label", p.title + " · " + (i + 1) + " of " + pages.length);
      dot.onclick = () => show(i);
      dots.append(dot);
      return dot;
    });
    function show(n) {
      n = (n + pages.length) % pages.length;
      pageByStation.set(station, n);
      const p = pages[n];
      page.replaceChildren();
      if (p.image) {
        const figure = element("figure", "", page),
          img = document.createElement("img");
        img.alt = p.title;
        img.decoding = "async";
        img.onload = () => figure.classList.add("loaded");
        img.onerror = () => figure.remove();
        img.src = p.image;
        figure.append(img);
      }
      const head = element("div", "", page);
      head.className = "page-head";
      if (p.logo?.src) {
        const logo = document.createElement("img");
        logo.src = p.logo.src;
        logo.alt = "";
        logo.className = "logo" + (p.logo.padded ? " padded" : "");
        if (p.logo.tone) logo.style.background = p.logo.tone;
        head.append(logo);
      }
      const heading = element("div", "", head);
      element("h3", p.title, heading);
      if (p.meta) element("small", p.meta, heading);
      element("p", p.text, page);
      if (p.tags?.length) {
        const tags = element("ul", "", page);
        tags.className = "tags";
        for (const tag of p.tags) element("li", tag, tags);
      }
      if (p.link) {
        const link = element("a", "Open ↗", page, "primary");
        link.href = p.link;
        link.target = p.link.startsWith("mailto:") ? "_self" : "_blank";
        link.rel = "noopener";
      }
      // Warm the neighbouring photos so paging feels instant.
      for (const d of [1, -1]) {
        const near = pages[(n + d + pages.length) % pages.length];
        if (near.image) new Image().src = near.image;
      }
      marks.forEach((m, i) => m.setAttribute("aria-current", String(i === n)));
      prev.onclick = () => show(n - 1);
      next.onclick = () => show(n + 1);
      root.scrollTop = 0;
    }
    show(pageByStation.get(station) || 0);
  }
  $("close").onclick = closePanel;
  return { openPanel, closePanel, element, listen };
}
