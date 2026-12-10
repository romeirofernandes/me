import { useLayoutEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { justify } from "@/lib/justify";

/**
 * A paragraph set justified, TeX style (see lib/justify.js). React renders
 * the words into a hidden source; the visible copy beside it is set line by
 * line. Until that's ready, the paragraph shows as normal.
 */
export function Paragraph({ children, ...props }) {
  const p = useRef(null);
  const source = useRef(null);
  const out = useRef(null);
  const navigate = useNavigate();

  useLayoutEffect(() => justify(p.current, source.current, out.current), []);

  // the copied links are plain anchors: send the site's own ones through the router
  const onClick = (event) => {
    const a = event.target.closest("a");
    if (!a || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const href = a.getAttribute("href") ?? "";
    if (href.startsWith("/") && !href.startsWith("//") && !a.target) {
      event.preventDefault();
      navigate(href);
    }
  };

  return (
    <p ref={p} {...props}>
      <span ref={source} className="fj-source">
        {children}
      </span>
      {/* filled in by justify(); React never puts anything in here */}
      <span ref={out} className="fj-out" onClick={onClick} />
    </p>
  );
}
