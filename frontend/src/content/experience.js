export const experience = [
  {
    id: "qrata",
    company: "Qrata",
    logo: "/qrata-logo.webp",
    // Brand colour for the logo frame; Qrata is on white so it gets padding.
    logoTone: "oklch(0.93 0.004 250)",
    logoPadded: true,
    position: "Backend Developer",
    type: "Internship",
    period: "Dec 2025 - Jun 2026",
    location: "Mumbai",
    description: [
      "Built a concurrent candidate ingestion pipeline that reduced manual talent addition time by 95% through automated resume parsing and batched processing.",
      "Integrated Gmail OAuth after independently securing Google's production approval, replacing shared-mailbox communication with recruiter-owned email workflows.",
      "Migrated recruiter-facing AI workflows from GPT-3.5 Turbo to Gemini 2.5 Flash Lite, reducing LLM inference costs by 60-70% while improving response quality.",
      "Introduced Slack-based candidate sharing, enabling real-time collaboration between talent partners and client hiring teams.",
    ],
    skills: ["Node.js", "Express", "MongoDB", "Gemini", "Gmail OAuth", "Slack API", "React"],
  },
  {
    id: "playtheory",
    company: "PlayTheory Labs",
    logo: "/playtheory-labs.webp",
    logoTone: "#3eaeb8",
    position: "Full Stack Developer",
    type: "Internship",
    period: "Jun 2025 - Oct 2025",
    location: "Remote",
    description: [
      "Developed a serverless architecture to handle 100,000 endpoints in an endpoint monitoring system.",
      "Integrated AWS Lambda with Layers to implement storing of ESBuilds of a Vite project to S3 to display it in an iframe for a V0 alternative.",
      "Built and deployed the backend with API key generation, role-based access control, and enforced rate and key limits for secure and efficient API usage.",
      "Developed core API system with endpoints for single-page, multi-page, and structured data extraction, including logging, key-based authentication, rate limiting, and credit-based usage tracking.",
    ],
    skills: ["React", "Node.js", "AWS Lambda", "S3", "API Design", "Serverless"],
  },
];
