"""Create a local-only glyph regression fixture in /tmp/font-audit."""

from pathlib import Path
import shutil

root = Path(__file__).resolve().parents[1]
out = Path("/tmp/font-audit")
out.mkdir(exist_ok=True)
css = []
for slug, family, src in [
    ("new-york", "New York", "scripts/font-sources/NewYork.ttf"),
    (
        "inter",
        "Inter",
        "frontend/node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2",
    ),
    ("lastoria", "Lastoria Bold Regular", "scripts/font-sources/Lastoria.otf"),
    (
        "playwrite",
        "Playwrite SK Variable",
        "frontend/node_modules/@fontsource-variable/playwrite-sk/files/playwrite-sk-fallback-wght-normal.woff2",
    ),
]:
    shutil.copy(root / src, out / (slug + ".font"))
    css.append(
        '@font-face{font-family:"'
        + family
        + '";src:url("/'
        + slug
        + '.font");font-weight:400;font-display:swap}'
    )
for app in ["blog", "frontend"]:
    shutil.copytree(root / app / "public/fonts", out / "fonts", dirs_exist_ok=True)
ext = (
    root
    / "frontend/node_modules/@fontsource/inter/files/inter-latin-ext-400-normal.woff2"
)
shutil.copy(ext, out / "inter-ext.font")
inter = root / "frontend/node_modules/@fontsource/inter"
for p in (inter / "files").glob("*"):
    shutil.copy(p, out / p.name)
css.append((inter / "index.css").read_text().replace("./files/", "/"))
body = "<style>body{margin:20px;background:#fff;color:#111}p{margin:5px 0} section{margin-bottom:12px} </style>"
for family in ["New York", "Inter", "Lastoria Bold Regular", "Playwrite SK Variable"]:
    body += (
        "<section style=\"font-family:'" + family + "',serif\"><p>" + family + "</p>"
    )
    for size, style in (
        [(14, ""), (16, "font-style:italic"), (24, "font-weight:700;font-style:italic")]
        if family in ["New York", "Inter"]
        else [(8, "")]
    ):
        text = (
            "AVATAR To fi ffi 0123456789 — “Hello…” café naïve résumé Ångström Āā Łł Œœ ‐ 中文 日本語 한국어"
            if family in ["New York", "Inter"]
            else "Romeiro Fernandes"
        )
        body += f'<p style="font-size:{size}px;{style}">{text}</p>'
    body += "</section>"
body += '<pre><code>const café = "中文"; // ffi → 42</code></pre><p lang="en" style="hyphens:auto;width:150px">internationalization interoperability</p>'
(out / "before.html").write_text(
    '<meta charset="utf-8"><style>' + "".join(css) + "</style>" + body
)
(out / "after.html").write_text(
    '<meta charset="utf-8"><style>'
    + "".join((root / a / "src/fonts.css").read_text() for a in ["blog", "frontend"])
    + "</style>"
    + body
)
