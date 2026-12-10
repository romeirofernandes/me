// Justified paragraphs, set the way TeX sets them: fast-justify picks every
// line break in a paragraph at once (with hyphenation), and hands back the
// word and letter spacing for each line. This file measures the words in the
// page's real fonts and lays the lines out.
//
// Each paragraph keeps its original content (what React renders) laid out
// but invisible, as the source to measure from, and shows a copy of it set
// line by line next to it. Links, bold and code are carried into the copy.

let engine = null;
const NARROW = 30; // ems: narrower than this, paragraphs stay ragged
let loading = null;

/** Fetch the engine (and the hyphenation patterns). Posts wait for it with their body. */
export function loadJustify() {
  loading ??= Promise.all([import("fast-justify"), import("fast-justify/english")])
    .then(([core, english]) => {
      engine = { ...core, hyphenate: english.hyphenate };
    })
    .catch(() => {}); // without it, paragraphs just stay as the browser sets them
  return loading;
}

// Only plain inline formatting can be split across lines; anything else
// (images, line breaks, components) and the paragraph is left alone.
const INLINE = new Set(["A", "STRONG", "B", "EM", "I", "CODE", "SPAN", "S", "DEL", "U", "MARK", "KBD", "SUB", "SUP", "SMALL", "ABBR"]);

function textNodes(root) {
  const nodes = [];
  let at = 0;
  const walk = (el) => {
    for (const child of el.childNodes) {
      if (child.nodeType === 3) {
        nodes.push({ node: child, start: at, end: at + child.data.length });
        at += child.data.length;
      } else if (child.nodeType === 1) {
        if (!INLINE.has(child.tagName)) return false;
        if (walk(child) === false) return false;
      }
    }
    return true;
  };
  return walk(root) ? nodes : null;
}

const styleAt = (nodes, offset) => {
  for (const n of nodes) if (offset < n.end) return n.node.parentElement;
  return nodes[nodes.length - 1].node.parentElement;
};

// Inline code has padding and a border, which the engine can't see: add each
// edge to the word it sits against, straight into the prefix sums of widths.
function addBoxEdges(prepared, nodes, root) {
  const starts = prepared.starts;
  if (!starts) return;
  const extra = new Float64Array(prepared.words.length);
  const wordAt = (offset) => {
    let i = 0;
    while (i + 1 < starts.length && starts[i + 1] <= offset) i++;
    return i;
  };
  const seen = new Set();
  for (const { node } of nodes) {
    for (let el = node.parentElement; el && el !== root; el = el.parentElement) {
      if (seen.has(el)) continue;
      seen.add(el);
      const cs = getComputedStyle(el);
      const left = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.marginLeft);
      const right = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth) + parseFloat(cs.marginRight);
      if (!left && !right) continue;
      const inside = nodes.filter((n) => el.contains(n.node));
      const first = inside.find((n) => n.node.data.trim());
      const last = inside.findLast((n) => n.node.data.trim());
      if (!first) continue;
      extra[wordAt(first.start + first.node.data.search(/\S/))] += left;
      extra[wordAt(last.start + last.node.data.trimEnd().length - 1)] += right;
    }
  }
  let sum = 0;
  for (let i = 0; i < extra.length; i++) {
    sum += extra[i];
    prepared.widths[i + 1] += sum;
  }
}

// Every measurement for a batch of paragraphs is taken in one go: one span
// per distinct piece of text, in the element it comes from, then one read.
function measureAll(requests) {
  const spans = requests.map(({ text, el }) => {
    const span = document.createElement("span");
    span.className = "fj-measure";
    span.textContent = text;
    el.appendChild(span);
    return span;
  });
  const widths = spans.map((span) => span.getBoundingClientRect().width);
  for (const span of spans) span.remove();
  return widths;
}

class Paragraph {
  constructor(p, source, out) {
    this.p = p;
    this.source = source;
    this.out = out;
    this.cache = new Map(); // element -> text -> width
    this.prepared = null;
    this.width = 0;
  }

  // the measure callbacks, either noting what's needed or answering from the cache
  measurer(record) {
    const get = (text, el) => {
      let byText = this.cache.get(el);
      if (!byText) this.cache.set(el, (byText = new Map()));
      if (byText.has(text)) return byText.get(text);
      if (!record) return 0;
      record.push({ text, el, byText });
      byText.set(text, 1); // a placeholder until the batch is read
      return 1;
    };
    const wordStyle = (word) => styleAt(this.nodes, this.prepared0.starts?.[word] ?? 0);
    // a gap is measured with the letters either side, in the style of the word before it
    const gapStyle = (word) => {
      const { starts, words } = this.prepared0;
      return styleAt(this.nodes, (starts?.[word] ?? 0) + words[word].length);
    };
    return {
      runs: (text, el) => get(text, el),
      hyphen: (text, word) => get(text, wordStyle(word)),
      kerning: (text, word) => get(text, gapStyle(word)),
    };
  }

  build(record) {
    const nodes = textNodes(this.source);
    if (!nodes || !nodes.some((n) => n.node.data.trim())) return false;
    this.nodes = nodes;
    const runs = nodes.map((n) => ({ text: n.node.data, style: n.node.parentElement }));
    const m = this.measurer(record);
    this.prepared0 = engine.prepare(runs, m.runs);
    // each line is drawn as one run of text, so letters kern against the
    // spaces next to them; the engine needs those measured too
    const kerned = engine.addKerning(this.prepared0, m.kerning);
    return engine.addHyphenation(kerned, engine.hyphenate, m.hyphen);
  }

  prepare() {
    const prepared = this.build(null);
    if (!prepared) return (this.prepared = null);
    addBoxEdges(prepared, this.nodes, this.source);
    this.prepared = prepared;
  }

  layout(force = false) {
    if (!this.prepared) return;
    const width = this.p.getBoundingClientRect().width;
    if (!width || (!force && Math.abs(width - this.width) < 0.5)) return;
    this.width = width;
    // in a narrow column (phones) there's too little room to spread the
    // spacing evenly, and justified lines go gappy: leave those ragged
    if (width < NARROW * parseFloat(getComputedStyle(this.p).fontSize)) {
      delete this.p.dataset.justified;
      this.out.replaceChildren();
      return;
    }
    let lines;
    try {
      lines = engine.breakLines(this.prepared, width).lines;
    } catch {
      return;
    }
    this.out.replaceChildren(this.render(lines));
    this.p.dataset.justified = "";
  }

  render(lines) {
    const { words, starts } = this.prepared;
    const frag = document.createDocumentFragment();
    for (const line of lines) {
      const last = line.end - 1;
      const from = starts[line.start] + (line.startOffset ?? 0);
      const to = starts[last] + (line.endOffset ?? words[last].length);
      const row = document.createElement("span");
      row.className = "fj-line";
      if (line.wordSpacing) row.style.wordSpacing = `${line.wordSpacing}px`;
      if (line.letterSpacing) row.style.letterSpacing = `${line.letterSpacing}px`;
      if (line.startHang) row.style.marginLeft = `${-line.startHang}px`;
      // copy each piece of text in, inside copies of the elements it sat in
      let open = []; // [source element, its copy] from the outside in
      for (const { node, start, end } of this.nodes) {
        if (end <= from || start >= to) continue;
        const text = node.data.slice(Math.max(from, start) - start, Math.min(to, end) - start);
        if (!text) continue;
        const chain = [];
        for (let el = node.parentElement; el !== this.source; el = el.parentElement) chain.unshift(el);
        let k = 0;
        while (k < open.length && k < chain.length && open[k][0] === chain[k]) k++;
        open = open.slice(0, k);
        for (let i = k; i < chain.length; i++) {
          const copy = chain[i].cloneNode(false);
          (i ? open[i - 1][1] : row).appendChild(copy);
          open.push([chain[i], copy]);
        }
        (open.length ? open[open.length - 1][1] : row).append(text);
      }
      // a generated hyphen is drawn by css, so it's never copied or read out
      const shown = row.textContent;
      if (line.isHyphenated && !/[-‐]$/.test(shown)) {
        row.dataset.hyphen = "";
        const hyphen = document.createElement("span");
        hyphen.className = "fj-hyphen";
        (open.length ? open[open.length - 1][1] : row).appendChild(hyphen);
      }
      frag.append(row);
    }
    return frag;
  }
}

// Paragraphs that mount together are measured together.
const live = new Set();
let queued = null;

function flush() {
  queued = null;
  if (!engine) return;
  const todo = [...live].filter((para) => !para.prepared && para.source.isConnected);
  const requests = [];
  for (const para of todo) {
    try {
      para.build(requests);
    } catch {
      para.failed = true;
    }
  }
  const widths = measureAll(requests);
  requests.forEach((r, i) => r.byText.set(r.text, widths[i]));
  for (const para of todo) {
    if (para.failed) continue;
    try {
      para.prepare();
      para.layout(true);
    } catch {
      para.failed = true;
    }
  }
}

const schedule = () => {
  if (queued) return;
  queued = true;
  queueMicrotask(flush);
};

// when a font finishes loading, everything is measured again
if (typeof document !== "undefined" && document.fonts) {
  document.fonts.addEventListener("loadingdone", () => {
    for (const para of live) {
      para.cache.clear();
      para.prepared = null;
      para.width = 0;
    }
    schedule();
  });
}

// Copying: the lines are separate rows, so the browser would copy a newline
// at the end of each and split hyphenated words in two. Rebuild the copied
// text with the rows run back together into plain paragraphs.
function onCopy(event) {
  const selection = getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return;
  const range = selection.getRangeAt(0);
  if (![...document.querySelectorAll(".fj-out")].some((out) => range.intersectsNode(out))) return;
  const frag = range.cloneContents();
  for (const el of frag.querySelectorAll(".fj-source, .fj-hyphen")) el.remove();
  for (const row of frag.querySelectorAll(".fj-line")) {
    const hyphenated = row.dataset.hyphen !== undefined;
    row.replaceWith(...row.childNodes, hyphenated || row === row.parentNode?.lastElementChild ? "" : " ");
  }
  for (const out of frag.querySelectorAll(".fj-out")) out.replaceWith(...out.childNodes);
  // let the browser turn what's left into text, with its usual paragraph breaks
  const holder = document.createElement("div");
  holder.style.cssText = "position:fixed;left:-99999px;top:0;width:600px;white-space:normal";
  holder.append(frag);
  document.body.append(holder);
  const text = holder.innerText;
  const html = holder.innerHTML;
  holder.remove();
  event.clipboardData.setData("text/plain", text);
  event.clipboardData.setData("text/html", html);
  event.preventDefault();
}

if (typeof document !== "undefined") document.addEventListener("copy", onCopy);

/** Set a paragraph justified. Returns a function that stops watching it. */
export function justify(p, source, out) {
  const para = new Paragraph(p, source, out);
  live.add(para);
  if (engine) schedule();
  else loadJustify().then(schedule);
  const watch = new ResizeObserver(() => para.prepared && para.layout());
  watch.observe(p);
  return () => {
    watch.disconnect();
    live.delete(para);
  };
}
