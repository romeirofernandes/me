// Brand assets from https://svgl.app use dark-surface variants where available.
export const techs = [
  { name: "React", logo: "/tech/react_dark.svg" },
  { name: "JavaScript", logo: "/tech/javascript.svg" },
  { name: "Node.js", logo: "/tech/nodejs.svg" },
  { name: "Express", logo: "/tech/expressjs_dark.svg" },
  { name: "Firebase", logo: "/tech/firebase.svg" },
  { name: "TailwindCSS", logo: "/tech/tailwindcss.svg" },
  { name: "HTML", logo: "/tech/html5.svg" },
  { name: "CSS", logo: "/tech/css.svg" },
  { name: "Python", logo: "/tech/python.svg" },
  { name: "C++", logo: "/tech/c-plusplus.svg" },
  { name: "MongoDB", logo: "/tech/mongodb-icon-dark.svg" },
  { name: "PostgreSQL", logo: "/tech/postgresql.svg" },
  { name: "Figma", logo: "/tech/figma.svg" },
  { name: "Flask", logo: "/tech/flask-dark.svg" },
  { name: "Java", logo: "/tech/java.svg" },
  { name: "Socket.io", logo: "/tech/socketio-icon-dark.svg" },
  { name: "Git", logo: "/tech/git.svg" },
  { name: "Vite", logo: "/tech/vite.svg" },
  { name: "C", logo: "/tech/c.svg" },
  { name: "Spline", logo: "/spline.webp" },
  { name: "Framer Motion", logo: "/tech/motion_dark.svg" },
  { name: "Next.js", logo: "/tech/nextjs_icon_dark.svg" },
  { name: "Supabase", logo: "/tech/supabase.svg" },
  { name: "Hono.js", logo: "/tech/hono.svg" },
];

export const techsMap = new Map(techs.map((t) => [t.name.toLowerCase(), t]));
