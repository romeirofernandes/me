export const profile = {
  name: "Romeiro Fernandes",
  handle: "@theromeirofern",
  avatar: "https://github.com/romeirofernandes.png",
  role: "21, Computer Engineer",
  location: "Bombay, India",
  timeZone: "Asia/Kolkata",
  email: "theromeirofernandes@gmail.com",
  resume: "/RomeiroFernandes_Resume.pdf",
  tagline: "Persistent. Adaptive. Funny.",
  bio: [
    "I'm a full-stack developer with MERN as my go to stack and a deep interest in AI/ML. Currently pursuing Computer Engineering at Fr. CRCE, Bandra.",
    "I love exploring new technologies and turning ideas into reality. Always striving to learn, grow, and collaborate with others.",
  ],
  quote: "If people call you crazy for working hard, you're doing something right.",
  github: "romeirofernandes",
};

export const socials = [
  { id: "github", label: "GitHub", href: "https://github.com/romeirofernandes" },
  { id: "x", label: "X", href: "https://x.com/whotookromeiro" },
  { id: "linkedin", label: "LinkedIn", href: "https://linkedin.com/in/romeirofernandes" },
  { id: "blog", label: "Blog", href: "https://blog.romeiro.dev" },
  { id: "mail", label: "Email", href: "mailto:theromeirofernandes@gmail.com" },
];

/** What I'm probably up to right now, in Bombay time. */
export function getStatus(date) {
  const day = date.getDay();
  const time = date.getHours() * 100 + date.getMinutes();

  if (day >= 1 && day <= 5) {
    if (time < 700) return "I'm probably sleeping.";
    if (time < 740) return "Gobbling breakfast.";
    if (time < 845) return "I'm travelling to college.";
    if (time < 1630) return "I'm attending lectures.";
    if (time < 1800) return "I'm travelling back home.";
    if (time < 2200) return "I'm working.";
    return "I'm chilling.";
  }

  if (time < 900) return "I'm probably sleeping.";
  if (time < 1000) return "Gobbling breakfast.";
  if (time < 1400) return "Wasting time, hmu";
  if (time < 1730) return "I'm working, probably.";
  return "I'm probably watching PL.";
}
