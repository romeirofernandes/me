import { projects } from "@/content/projects";
import { Section } from "@/components/layout/Section";
import { ProjectRing } from "@/components/sections/ProjectRing";

const GITHUB = { light: "/tech/github_light.svg", dark: "/tech/github_dark.svg" };

export function Projects() {
  return (
    <Section id="projects" revealHeading={false} label="Projects" title="Projects I have worked on">
      <ProjectRing projects={projects} github={GITHUB} />
    </Section>
  );
}
