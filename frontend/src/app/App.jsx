import { useEffect } from "react";
import { LazyMotion, MotionConfig } from "motion/react";
import { SoundProvider } from "@/components/sound/SoundProvider";
import { Sky } from "@/components/layout/Sky";
import { Island } from "@/components/layout/Island";
import { Footer } from "@/components/layout/Footer";
import { SectionDivider } from "@/components/layout/SectionDivider";
import { Hero } from "@/components/sections/Hero";
import { Activity } from "@/components/sections/Activity";
import { Stack } from "@/components/sections/Stack";
import { Experience } from "@/components/sections/Experience";
import { Projects } from "@/components/sections/Projects";
import { Achievements } from "@/components/sections/Achievements";
import { Contact } from "@/components/sections/Contact";
import { Outro } from "@/components/sections/Outro";

const loadMotionFeatures = () => import("@/lib/motion-features").then((module) => module.default);

export default function App() {
  useEffect(() => {
    if (import.meta.env.PROD) {
      import("@vercel/analytics").then(({ inject }) => inject()).catch(() => {
        // Analytics is optional.
      });
    }
  }, []);

  if (window.location.pathname !== "/") return null;

  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={loadMotionFeatures} strict>
      <SoundProvider>
        <div id="top" className="relative isolate min-h-dvh overflow-x-clip">
          <Sky />
          <div aria-hidden="true" className="page-rails" />
          <Island />
          <main className="relative mx-auto max-w-2xl">
            <Hero />
            <SectionDivider />
            <Activity />
            <SectionDivider />
            <Stack />
            <SectionDivider />
            <Experience />
            <SectionDivider />
            <Projects />
            <SectionDivider />
            <Achievements />
            <SectionDivider />
            <Contact />
            <SectionDivider />
            <Outro />
          </main>
          <div className="relative mx-auto max-w-2xl">
            <Footer />
          </div>
        </div>
      </SoundProvider>
      </LazyMotion>
    </MotionConfig>
  );
}
