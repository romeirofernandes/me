# Font audit

Both sites keep their existing family declarations, fallback stacks, synthetic weights/italics, and `font-display: swap`. Font processing is manual; neither build invokes it. Original custom fonts live in `scripts/font-sources`, outside public assets. Generated WOFF2, CSS and preload links are committed.

## Bytes

These are font payload bytes, excluding HTTP headers and CSS. Core / extended / combined:

- New York: **59,628 → 18,744 / 12,980 / 31,724**.
- Lastoria: **177,816 → 60,656 / 15,352 / 76,008**.
- Inter Latin + Latin extended: **54,368 → 15,124 / 6,108 / 21,232**. The old ordinary page downloaded only the 23,692-byte Latin file.
- Playwrite SK: **71,828 → 24,448 / 29,032 / 53,480**.
- DM Sans Variable: zero downloaded bytes before and after. Its unused import was removed. The existing heading family is `DM Sans`, whereas the imported face was `DM Sans Variable`; the existing system fallback appearance is preserved.
- Open Sans: zero font bytes before and after. The GenAI component still requests its Google CSS, but its inline family is overridden by the blog's existing `!important` rules. Its remote faces remain unloaded. That CSS request was left unchanged.

Cold production page payloads:

- Blog `/`: **59,628 → 18,744**.
- Blog `/resources`: **59,628 → 18,744**.
- Blog `/hackathons`: **59,628 → 18,744**.
- Blog `/blogs/why-start-blog`: **59,628 → 18,744**.
- Blog `/blogs/5x-hackathon-winner`: **59,628 → 18,744**.
- Blog `/blogs/macbook-exams-and-more`: **59,628 → 31,724** (extended for `é` in “cliché”).
- Blog `/blogs/7305-days-old-now`: **59,628 → 18,744**.
- Blog `/blogs/genai-hackathon-25`: **59,628 → 18,744**.
- Blog `/blogs/qrata-internship`: **59,628 → 18,744**.
- Blog `/unsubscribe` without a token: **59,628 → 18,744**.
- Blog `/send-email` initial state: **59,628 → 18,744**.
- Portfolio `/`, including intro and settled page: **273,336 → 100,228**.

Before: no font preloads on either site. The portfolio's four background image preloads are unchanged. After: every blog route preloads New York core; the portfolio preloads Lastoria, Inter and Playwrite cores. No extended face is preloaded. On cold pages, extended loads only on the MacBook article. The glyph fixture explicitly exercises extended downloads too.

[Cold production requests](cold-network.json) include all routes, preload URLs, decoded response sizes and font statuses. Each page used a separate localhost origin to avoid Chromium's warm font cache eagerly reusing a previously loaded extended face. [Earlier baseline/dev measurements](network.json) include the original requests; zero decoded sizes there mean cache reuse, not zero-byte fonts.

## Inventory and usage

[Detailed inventory](inventory.json) records original and generated sizes, hashes, glyph counts, character counts, variable axes, GSUB/GPOS features, hint tables and glyph instruction counts. [Baseline build assets](baseline-assets.json) also inventories unused language subsets, WOFF compatibility copies and DM Sans shipped by the old CSS imports.

The original fonts have 266 New York glyphs, 362 Lastoria glyphs, 519 Inter Latin / 785 Inter extended glyphs, and 834 Playwrite glyphs. Only Playwrite among the loaded fonts is variable: `wght` 100–400, default 400. It is instantiated at 400 because every use, including both SVG text nodes and the inline component stylesheet, requests 400. No other used font has axes to trim.

[Rendered usage](rendered-usage.json) groups actual DOM characters by computed family, weight, style, feature settings, variation settings and hyphenation on every route. Source inspection also covered component-local CSS, JSX attributes, utility classes and inline styles, including transient SVG text that disappears after the intro:

- New York is the blog's static 400 face. Its synthetic light/medium/semibold/bold and 800 headings remain synthetic. Italics and bold inside italics use that same original face. The broad `p, span, div, article, section, li, td, th` rule overrides `font-mono`, `font-serif`, and component-local family declarations on those elements. Actual semantic `code` still follows its existing cascade.
- Inter is static 400. Portfolio utility weights 200–700 retain the browser's existing matching and synthesis; they do not justify inventing new static or variable weights.
- Lastoria is used by `Signature` SVG text at 400, currently “Romeiro Fernandes”. Playwrite is the intro lettering at 400, including explicit `font-variation-settings: 'wght' 400`.
- `RainbowTextEffect` requests Open Sans italic 600 inline, but its `div`/`p` are New York because of the existing important rule. Video player/image-modal Inter overrides are similarly subject to that cascade. `Resources` uses inline `font: inherit`.
- No source enables optional numeric fractions, tabular figures, swashes or titling features. Drop Inter `dnom/frac/numr/pnum/tnum` and Lastoria `swsh/titl`; retain default shaping, contextual alternates, ligatures, kerning and mark positioning where applicable. Subsetting removes empty features automatically.
- No source currently declares `hyphens: auto`; U+2010 is explicitly in the retained set for future/native hyphenation where the original font supports it. Missing original glyphs are not manufactured.

The character census conservatively includes all source characters, Latin-1 and Latin Extended-A, intersected with each original font's real cmap. Core contains visible ASCII, curly quotes, en/em dashes, ellipsis, middle dot, bullet and NBSP where supported. Each face declares only its exact generated cmap ranges. Core and extended ranges do not overlap. CJK remains on the existing system fallback; no CJK glyphs are added.

## Rendering exceptions and rejected savings

No visible differences are accepted as rounding. No content or fallback-font changes were made.

1. **Inter keeps its original Latin coverage together in core.** An ASCII-only Inter core is 10,968 bytes, 4,156 bytes smaller, but splitting accented words changes shaping across font runs. The wider core preserves the old Latin/extended partition. A trial merging the source subsets also changed kerning; the final script subsets each original separately.
2. **Rendering-sensitive hints are retained.** New York keeps instructions and hint tables; Inter and Playwrite retain their small `prep` tables. Removing them changed rasterization in the fixture: [rejected diff](rejected-hints-diff.png), **12,378 changed pixels**, not harmless rounding. Removing all hints would save 21,216 bytes across New York's two files and 76 across Inter's. Playwrite's unhinted pair is actually 68 bytes larger after WOFF2 compression. Lastoria has no instruction programs and its generated files omit hint data. [Exact candidate sizes](hint-cost.json).
3. Latin Extended-A coverage is limited to glyphs actually present in the original source fonts. Original unsupported characters, including CJK, continue to use the same fallback stack.
4. The remote Open Sans stylesheet is unchanged because it contributes no rendered font bytes today. No new Open Sans binaries are introduced.

Internal family/full/PostScript/unique names of every modified font are renamed to `Site …`, including OFL faces, while copyright/license records remain. Fontsource OFL licenses are committed next to the generated portfolio fonts. CSS family names stay unchanged. There is no generated fallback face between core and extended.

## Pixel proof

Baseline: production builds from commit `0b191eb`, using the same content as this change. Both original builds were saved before editing typography. A baseline page was allowed to settle, then its body was cloned to freeze clocks, live counters and animations. Before and after screenshots used that identical DOM and viewport; only font-face rules were replaced. This avoids mislabeling time-dependent content as a typography difference. The final production builds were separately used for cold network checks.

**26 comparisons, all zero changed pixels, zero tolerance:**

- 1280×800: blog home, Why Start Blog, Qrata, GenAI, Resources, MacBook, and portfolio, each at scroll positions 0, 900 and 1800.
- 390×844: MacBook and portfolio at top and bottom (including the signature).
- 1280×800 glyph fixture: accents, Latin Extended-A, punctuation, kerning, ligatures, synthetic italic and bold italic, custom lettering, semantic code, native hyphenation, Chinese/Japanese/Korean fallback.

[Results and corresponding before/after/diff PNG names](pixel-results.json). Black diff images mean exact equality. The rejected hint-removal comparison is stored separately. Accepted results contain no content differences, regressions, or subpixel-rounding allowances. These are Chromium/Linux results; Firefox, Safari and other rasterizers were not pixel-tested.

Both `npm run build --prefix blog` and `npm run build --prefix frontend` pass. Existing bundle-size warnings remain. Repeated font generation produces identical SHA-256 hashes. Generation reopens WOFF2 outputs, verifies exact cmap coverage, checks advances against source metrics, and checks that no variable axes or CJK glyphs remain.

## Rerun manually

From the repository root:

```sh
npm ci --prefix frontend
python3 -m venv /tmp/site-fonts
/tmp/site-fonts/bin/pip install -r scripts/fonts-requirements.txt
/tmp/site-fonts/bin/python scripts/fonts.py
```

This updates eight fonts, two CSS files, both HTML preload blocks, licenses and `inventory.json`. Review and commit all generated changes. It is intentionally absent from npm build scripts.

Rerun after content gains characters, a font dependency/source changes, or typography changes. When weights, inline overrides, axis settings, features, languages or dynamic content change, first review the usage assumptions and edit the script's specs/features/character policy as needed; a source-character scan alone cannot infer those decisions. Keep Latin-1/Extended-A and U+2010. Do not change hinting defaults without explicit visual approval.

For a quick local fixture:

```sh
/tmp/site-fonts/bin/python scripts/font-fixture.py
python3 -m http.server 5190 --directory /tmp/font-audit
```

Capture `/before.html` and `/after.html` at the same viewport after `document.fonts.ready`, then compare with:

```sh
/tmp/site-fonts/bin/python scripts/compare-font-pixels.py before.png after.png diff.png
```

That command exits nonzero for any changed pixel. Reproduce the full page baseline by building `0b191eb` in a separate checkout with the same package locks; compare frozen identical content as above, including inline-font components, accents, code and CJK. Inspect cold production font requests again. Any new difference requires investigation, not a tolerance increase.

Embedding core fonts in global CSS and idle precaching of extended files are deferred; neither is enabled here.
