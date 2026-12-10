// Things i keep coming back to while building websites, on a few shelves.
const shelf = (id, name, items) => ({
  id,
  name,
  items: items.map(([what, url]) => ({ what, url, host: new URL(url).hostname.replace(/^www\./, "") })),
});

export const shelves = [
  shelf("inspiration", "inspiration", [
    ["inspiring websites", "https://supercreative.design/1000-inspiring-websites"],
    ["hero inspiration", "https://www.supahero.io/"],
    ["design inspiration", "https://sprrrint.com/"],
    ["design inspiration", "https://mobbin.com/"],
    ["design showcase", "https://dribbble.com/"],
    ["design inspiration", "https://behance.net/"],
    ["design inspiration", "https://pinterest.com/"],
  ]),
  shelf("components", "components", [
    ["cool components", "https://21st.dev/"],
    ["ai ui builder", "https://v0.dev/"],
    ["react ui components", "https://ui.shadcn.com/"],
    ["lowkey better than shadcn", "https://originui.com/"],
    ["similar to origin ui", "https://hextaui.com/"],
    ["ui library", "https://magicui.design/"],
    ["ui library", "https://ui.aceternity.com/"],
    ["themes for shadcn", "https://tweakcn.com/"],
  ]),
  shelf("colour-and-type", "colour & type", [
    ["colour gradients", "https://hypercolor.dev"],
    ["colour palettes", "https://www.happyhues.co/"],
    ["font library", "https://fontsource.com/"],
  ]),
  shelf("assets-and-tools", "assets & tools", [
    ["device mockups", "https://shots.so/"],
    ["code screenshots", "https://ray.so/"],
    ["avatar generator", "https://getavataaars.com/"],
    ["background remover", "https://www.experte.com/background-remover"],
    ["free illustrations", "https://storyset.com/"],
    ["design resources", "https://undesign.learn.uno/"],
    ["neumorphism generator", "https://neumorphism.io/"],
    ["svg wave generator", "https://getwaves.io/"],
    ["patterns and backgrounds", "https://patterncraft.fun/"],
  ]),
];
