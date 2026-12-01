import { projects } from "../src/content/projects.js";
import { experience } from "../src/content/experience.js";
import { achievements } from "../src/content/achievements.js";
import { profile, socials } from "../src/content/profile.js";

// A frequency identifies one island. Its transmissions follow the same source
// records as the portfolio, so adding a project also puts it on the air.
export const stations = [
  {
    name: "Studio Cay",
    band: "Projects",
    x: 496,
    z: 530,
    frequency: "118.20",
    pages: projects.map((p) => ({
      title: p.name,
      text: p.description,
      link: p.live,
    })),
  },
  {
    name: "Harbour Point",
    band: "Experience",
    x: 800,
    z: 730,
    frequency: "121.40",
    pages: experience.map((p) => ({
      title: p.company,
      text: [p.position + " · " + p.period, ...p.description].join("\n\n"),
    })),
  },
  {
    name: "Laurel Ridge",
    band: "Achievements",
    x: 260,
    z: 810,
    frequency: "124.75",
    pages: achievements.map((p) => ({
      title: p.project,
      text: p.place + " · " + p.name + "\n\n" + p.summary,
    })),
  },
  {
    name: "Logbook Shoal",
    band: "Journal",
    x: 190,
    z: 300,
    frequency: "127.30",
    pages: [
      { title: "From Bombay", text: profile.bio.join("\n\n") },
      {
        title: "Résumé",
        text: profile.role + " · " + profile.location,
        link: profile.resume,
      },
    ],
  },
  {
    name: "Post Island",
    band: "Contact",
    x: 810,
    z: 200,
    frequency: "130.60",
    pages: socials.map((s) => ({
      title: s.label,
      text: s.id === "mail" ? profile.email : s.href,
      link: s.href,
    })),
  },
];
