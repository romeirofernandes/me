const experiences = [
  {
    id: "qrata",
    company: "Qrata",
    logo: "/qrata-logo.webp",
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

function ChevronDownIcon({ className }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={className}><path d="M6 9l6 6 6-6"/></svg>;
}

export default function WorkExperience() {
  return (
    <section id="experience" className="relative z-10 mx-auto w-full max-w-[98vw]">
      <h2 className="mb-6 px-4 text-left text-xl font-bold tracking-tight text-[var(--heading-text)] sm:text-2xl md:px-0 md:text-3xl">
        Places I've Worked At
      </h2>
      <div className="w-full space-y-8 px-2 md:px-0">
        {experiences.map((exp) => (
          <details key={exp.id} className="experience-card isolate overflow-hidden rounded-xl border border-white/10 bg-[var(--glass-bg)] shadow-xl backdrop-blur-xl">
            <summary className="relative block w-full cursor-pointer list-none p-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white/70 sm:p-6" data-cuelume-press data-cuelume-release>
              <span className="flex items-center gap-3 pr-10 sm:gap-4">
                <img src={exp.logo} alt="" className="size-12 shrink-0 rounded-md object-contain shadow-lg sm:size-16" width={64} height={64} loading="lazy" decoding="async" />
                <span className="min-w-0">
                  <span className="block truncate text-base leading-tight font-semibold text-white sm:text-lg">{exp.company}</span>
                  <span className="mt-1 block text-sm leading-snug text-white/80 sm:text-base">{exp.position}</span>
                </span>
              </span>
              <span className="mt-4 flex flex-wrap items-center gap-2 text-xs text-white/60 sm:text-sm">
                <span>{exp.type}</span>
                <span aria-hidden="true" className="text-white/30">•</span>
                <span>{exp.period}</span>
                <span aria-hidden="true" className="text-white/30">•</span>
                <span>{exp.location}</span>
              </span>
              <ChevronDownIcon className="experience-chevron absolute top-6 right-6 size-4 text-white/60 sm:top-8 sm:right-8" />
            </summary>
            <div className="px-4 pb-4 sm:px-6 sm:pb-6">
              <ul className="list-disc space-y-4 pl-4 text-sm leading-relaxed text-white/90 marker:text-white/40">
                {exp.description.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <div className="mt-5 flex flex-wrap gap-2">
                {exp.skills.map((skill) => (
                  <span key={skill} className="rounded-full border border-white/10 bg-[var(--glass-bg-20)] px-3 py-1 text-xs font-medium text-white/80">{skill}</span>
                ))}
              </div>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
