// Brand marks from https://svgl.app. `dark` is the variant drawn for dark surfaces.
export const stack = [
  { name: "React", light: "/tech/react_light.svg", dark: "/tech/react_dark.svg" },
  { name: "JavaScript", light: "/tech/javascript.svg" },
  { name: "Node.js", light: "/tech/nodejs.svg" },
  { name: "Express", light: "/tech/expressjs.svg", dark: "/tech/expressjs_dark.svg" },
  { name: "MongoDB", light: "/tech/mongodb-icon-light.svg", dark: "/tech/mongodb-icon-dark.svg" },
  { name: "Next.js", light: "/tech/nextjs_icon_dark.svg" },
  { name: "TailwindCSS", light: "/tech/tailwindcss.svg" },
  { name: "Firebase", light: "/tech/firebase.svg" },
  { name: "Supabase", light: "/tech/supabase.svg" },
  { name: "PostgreSQL", light: "/tech/postgresql.svg" },
  { name: "Hono.js", light: "/tech/hono.svg" },
  { name: "Socket.io", light: "/tech/socketio-icon-light.svg", dark: "/tech/socketio-icon-dark.svg" },
  { name: "Framer Motion", light: "/tech/motion.svg", dark: "/tech/motion_dark.svg" },
  { name: "Python", light: "/tech/python.svg" },
  { name: "Flask", light: "/tech/flask-light.svg", dark: "/tech/flask-dark.svg" },
  { name: "C++", light: "/tech/c-plusplus.svg" },
  { name: "C", light: "/tech/c.svg" },
  { name: "Java", light: "/tech/java.svg" },
  { name: "HTML", light: "/tech/html5.svg" },
  { name: "CSS", light: "/tech/css.svg" },
  { name: "Vite", light: "/tech/vite.svg" },
  { name: "Git", light: "/tech/git.svg" },
  { name: "Figma", light: "/tech/figma.svg" },
  { name: "Spline", light: "/spline.webp" },
];

// Logos for skills that only show up under experience.
export const extraLogos = [
  { name: "Gemini", light: "/tech/gemini.svg" },
  { name: "Gmail OAuth", light: "/tech/gmail.svg" },
  { name: "Slack API", light: "/tech/slack.svg" },
  { name: "AWS Lambda", light: "/tech/aws_light.svg", dark: "/tech/aws_dark.svg" },
  { name: "S3", light: "/tech/aws_light.svg", dark: "/tech/aws_dark.svg" },
];

export const stackByName = new Map([...stack, ...extraLogos].map((tech) => [tech.name.toLowerCase(), tech]));
