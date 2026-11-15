#!/usr/bin/env python3
"""Manual only: pip install -r scripts/fonts-requirements.txt; python scripts/fonts.py."""

import json, re, hashlib, shutil, copy
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
CORE = set(range(32, 127)) | set(map(ord, "‘’“”–—…·• "))
KEEP = set(range(0x20, 0x180)) | {0x2010}
for app in ["blog", "frontend"]:
    for p in (ROOT / app / "src").rglob("*"):
        if p.suffix in [".jsx", ".js", ".css"]:
            KEEP.update(map(ord, p.read_text()))


def inventory(p):
    f = TTFont(p)
    return dict(
        file=str(p.relative_to(ROOT)),
        bytes=p.stat().st_size,
        sha256=hashlib.sha256(p.read_bytes()).hexdigest(),
        glyphs=len(f.getGlyphOrder()),
        characters=len(f.getBestCmap()),
        axes=(
            {
                a.axisTag: [a.minValue, a.defaultValue, a.maxValue]
                for a in f["fvar"].axes
            }
            if "fvar" in f
            else {}
        ),
        features={
            t: sorted({r.FeatureTag for r in f[t].table.FeatureList.FeatureRecord})
            for t in ["GSUB", "GPOS"]
            if t in f
        },
        hinting=[t for t in ["fpgm", "prep", "cvt ", "hdmx", "VDMX", "LTSH"] if t in f],
        glyph_instructions=(
            sum(
                bool(
                    getattr(f["glyf"][g], "program", None)
                    and f["glyf"][g].program.getBytecode()
                )
                for g in f.getGlyphOrder()
            )
            if "glyf" in f
            else 0
        ),
    )


def ranges(chars):
    out = []
    for c in sorted(chars):
        if out and c == out[-1][-1] + 1:
            out[-1].append(c)
        else:
            out.append([c])
    return ",".join(
        "U+%04X" % r[0] + ("-%04X" % r[-1] if len(r) > 1 else "") for r in out
    )


specs = [
    ("blog", "new-york", "New York", [ROOT / "scripts/font-sources/NewYork.ttf"], None),
    (
        "frontend",
        "lastoria",
        "Lastoria Bold Regular",
        [ROOT / "scripts/font-sources/Lastoria.otf"],
        None,
    ),
    (
        "frontend",
        "inter",
        "Inter",
        list(
            (ROOT / "frontend/node_modules/@fontsource/inter/files").glob(
                "inter-latin*-400-normal.woff2"
            )
        ),
        None,
    ),
    (
        "frontend",
        "playwrite",
        "Playwrite SK Variable",
        [
            ROOT
            / "frontend/node_modules/@fontsource-variable/playwrite-sk/files/playwrite-sk-fallback-wght-normal.woff2"
        ],
        {"wght": 400},
    ),
]
report = []
css = {"blog": [], "frontend": []}
for app, slug, family, paths, axes in specs:
    paths = sorted(paths)
    before = [inventory(p) for p in paths]
    font = TTFont(paths[-1])
    if axes:
        font = instantiateVariableFont(font, axes, inplace=True)
    # Preserve shaping defaults; opt-in numeric alternates are not requested anywhere.
    features = [
        "calt",
        "ccmp",
        "locl",
        "liga",
        "clig",
        "rlig",
        "kern",
        "mark",
        "mkmk",
        "dist",
    ]
    outputs = []
    seen = set()
    core = CORE | (
        set(
            TTFont(
                next(p for p in paths if p.name == "inter-latin-400-normal.woff2")
            ).getBestCmap()
        )
        & KEEP
        if slug == "inter"
        else set()
    )
    for label, chars in [("core", core), ("extended", KEEP - core)]:
        f = (
            TTFont(
                next(
                    p
                    for p in paths
                    if p.name
                    == f'inter-latin{"-ext" if label=="extended" else ""}-400-normal.woff2'
                )
            )
            if slug == "inter"
            else copy.deepcopy(font)
        )
        options = subset.Options()
        options.layout_features = features
        options.hinting = slug != "lastoria"
        options.recalc_timestamp = False
        original_cmap = f.getBestCmap()
        expected = {c: f["hmtx"][g][0] for c, g in original_cmap.items() if c in chars}
        sub = subset.Subsetter(options=options)
        sub.populate(unicodes=chars)
        sub.subset(f)
        # Use distinct internal names for every modified font, preserving copyright/license.
        for n in f["name"].names:
            if n.nameID in [1, 3, 4, 6, 16]:
                value = (
                    ("Site " + slug + " " + label)
                    if n.nameID != 6
                    else ("Site-" + slug + "-" + label)
                )
                n.string = value.encode(n.getEncoding(), errors="replace")
        f.recalcTimestamp = False
        f.flavor = "woff2"
        p = ROOT / app / "public/fonts" / f"{slug}-{label}.woff2"
        p.parent.mkdir(parents=True, exist_ok=True)
        f.save(p)
        check = TTFont(p)
        actual = set(check.getBestCmap())
        assert not (actual & seen)
        seen.update(actual)
        assert actual == set(expected)
        assert all(
            check["hmtx"][check.getBestCmap()[c]][0] == width
            for c, width in expected.items()
        )
        assert not any(0x3400 <= c <= 0x9FFF for c in actual)
        assert "fvar" not in check
        outputs.append(inventory(p))
        css[app].append(
            '@font-face {\n  font-family: "%s";\n  font-style: normal;\n  font-weight: 400;\n  font-display: swap;\n  src: url("/fonts/%s-%s.woff2?v=%s") format("woff2");\n  unicode-range: %s;\n}'
            % (
                family,
                slug,
                label,
                hashlib.sha256(p.read_bytes()).hexdigest()[:12],
                ranges(actual),
            )
        )
    report.append(dict(font=slug, before=before, after=outputs))
for app in css:
    (ROOT / app / "src/fonts.css").write_text(
        "/* Generated by scripts/fonts.py. Do not edit. */\n"
        + "\n\n".join(css[app])
        + "\n"
    )
for app in css:
    index = ROOT / app / "index.html"
    text = index.read_text()
    text = re.sub(
        r"    <!-- fonts:start -->.*?<!-- fonts:end -->\n", "", text, flags=re.S
    )
    links = []
    for url in re.findall(r'url\("([^"]+-core\.woff2[^"]*)"\)', "\n".join(css[app])):
        links.append(
            f'    <link rel="preload" href="{url}" as="font" type="font/woff2" crossorigin />'
        )
    text = text.replace(
        "  </head>",
        "    <!-- fonts:start -->\n"
        + "\n".join(links)
        + "\n    <!-- fonts:end -->\n  </head>",
    )
    index.write_text(text)
(ROOT / "docs/fonts/inventory.json").write_text(json.dumps(report, indent=2) + "\n")

for package, name in [
    ("@fontsource/inter", "Inter"),
    ("@fontsource-variable/playwrite-sk", "Playwrite"),
]:
    target = ROOT / "frontend/public/fonts/licenses" / f"{name}.txt"
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(ROOT / "frontend/node_modules" / package / "LICENSE", target)
