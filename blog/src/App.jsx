import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { LazyMotion, domMax, MotionConfig } from "motion/react";
import { Analytics } from "@vercel/analytics/react";
import { getScroller } from "./lib/scroller";
import { usePhone } from "./lib/usePhone";
import Home from "./pages/Home";
import Post from "./pages/Post";
import NotFound from "./pages/NotFound";

const Hackathons = lazy(() => import("./pages/Hackathons"));
const Resources = lazy(() => import("./pages/Resources"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const SendMail = lazy(() => import("./pages/SendMail"));
const Pond = lazy(() => import("./components/pond/Pond"));
const LiveCursors = lazy(() => import("./components/cursors/LiveCursors"));

export default function App() {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <ScrollReset />
        <Suspense>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/blogs/:slug" element={<Post />} />
            <Route path="/hackathons" element={<Hackathons />} />
            <Route path="/resources" element={<Resources />} />
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            <Route path="/send-email" element={<SendMail />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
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
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    else (getScroller() ?? window).scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

// Phones keep it plain; the pond (and its download) is for bigger screens.
function PondOffPhones() {
  return usePhone() ? null : <Pond />;
}
