import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { LazyMotion, domMax, MotionConfig } from "motion/react";
import { Analytics } from "@vercel/analytics/react";
import { headingTarget } from "./lib/scrollTo";
import { getScroller } from "./lib/scroller";
import { usePhone } from "./lib/usePhone";
import { preloadAll } from "./lib/body";
import Home from "./pages/Home";
import Post from "./pages/Post";
import NotFound from "./pages/NotFound";

const pages = { hackathons: () => import("./pages/Hackathons"), resources: () => import("./pages/Resources") };
const Hackathons = lazy(pages.hackathons);
const Resources = lazy(pages.resources);
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const SendMail = lazy(() => import("./pages/SendMail"));
const Pond = lazy(() => import("./components/pond/Pond"));
const LiveCursors = lazy(() => import("./components/cursors/LiveCursors"));

export default function App() {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Preload />
        {/* a page still on its way shows the same bare sheet as the first frame */}
        <Suspense fallback={<Shell />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/blogs/:slug" element={<Post />} />
            <Route path="/hackathons" element={<Hackathons />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            <Route path="/send-email" element={<SendMail />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <ScrollReset />
        </Suspense>
        {/* each extra on its own, so the page never waits for the water or the
            cursors (and the database behind them) to download */}
        <Suspense fallback={null}>
          <PondOffPhones />
        </Suspense>
        <Suspense fallback={null}>
          <LiveCursors />
        </Suspense>
        <Analytics />
      </MotionConfig>
    </LazyMotion>
  );
}

// New page, start at the top - unless the link points at a heading.
function ScrollReset() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    // the page scrolls inside its sheet, except on phones, where the window does
    const scroller = getScroller();
    if (!hash) {
      (scroller ?? window).scrollTo(0, 0);
      return;
    }
    let id;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }
    const el = document.getElementById(id);
    if (!el) return;
    const jump = () => {
      if (scroller) scroller.scrollTop = headingTarget(scroller, el);
      else el.scrollIntoView();
    };
    const frame = requestAnimationFrame(jump);
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  return null;
}

// After the first page settles, everything else is fetched in the background,
// so moving around never waits on the network.
function Preload() {
  useEffect(() => {
    const id = setTimeout(() => {
      preloadAll();
      Object.values(pages).forEach((load) => load().catch(() => {}));
    }, 800);
    return () => clearTimeout(id);
  }, []);
  return null;
}

// The blank sheet index.html draws on the first frame (styled there).
function Shell() {
  return (
    <div className="shell" aria-hidden="true">
      <div />
    </div>
  );
}

// Phones keep it plain; the pond (and its download) is for bigger screens.
function PondOffPhones() {
  return usePhone() ? null : <Pond />;
}
