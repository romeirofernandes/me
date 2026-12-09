import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { LazyMotion, domMax, MotionConfig } from "motion/react";
import { Analytics } from "@vercel/analytics/react";
import Home from "./pages/Home";
import Post from "./pages/Post";
import NotFound from "./pages/NotFound";
import { Contours } from "./components/layout/Contours";

const Hackathons = lazy(() => import("./pages/Hackathons"));
const Resources = lazy(() => import("./pages/Resources"));
const Unsubscribe = lazy(() => import("./pages/Unsubscribe"));
const SendMail = lazy(() => import("./pages/SendMail"));
const LiveCursors = lazy(() => import("./components/cursors/LiveCursors"));

export default function App() {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Contours />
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
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
