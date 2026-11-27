// ASCII pieces for the side gutters. Rendered with ASCII Magic ("Characters"
// style) from public-domain NASA photos, then
// stored as white-on-transparent masks in /public/ascii so the theme can tint
// them. Keyed by section id; they alternate sides down the page.
export const art = {
  github: { left: { src: "/ascii/moon.png", label: "the Moon" } },
  stack: { right: { src: "/ascii/saturn.png", label: "Saturn" } },
  experience: { left: { src: "/ascii/earth.png", label: "Earth" } },
  projects: { right: { src: "/ascii/jupiter.png", label: "Jupiter" } },
  achievements: { left: { src: "/ascii/mars.png", label: "Mars" } },
  outro: { right: { src: "/ascii/eclipse.png", label: "a total eclipse" } },
};
