import { projects } from "../src/content/projects.js";
import { experience } from "../src/content/experience.js";
import { achievements } from "../src/content/achievements.js";
import { profile, socials } from "../src/content/profile.js";

// Each destination reads from the same records as its portfolio section.
export const stations = [
  {
    name: "Studio Cay",
    band: "Projects",
    pages: projects.map((p) => ({
      title: p.name,
      text: p.description,
      link: p.live,
    })),
  },
  {
    name: "Harbour Point",
    band: "Experience",
    pages: experience.map((p) => ({
      title: p.company,
      text: [p.position + " · " + p.period, ...p.description].join("\n\n"),
    })),
  },
  {
    name: "Laurel Ridge",
    band: "Achievements",
    pages: achievements.map((p) => ({
      title: p.project,
      text: p.place + " · " + p.name + "\n\n" + p.summary,
    })),
  },
  {
    name: "Logbook Shoal",
    band: "About me",
    pages: [
      { title: profile.name, text: [profile.role + " · " + profile.location, ...profile.bio].join("\n\n") },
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
    pages: socials.map((s) => ({
      title: s.label,
      text: s.id === "mail" ? profile.email : s.href,
      link: s.href,
    })),
  },
];
