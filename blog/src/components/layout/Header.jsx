import { useLayoutEffect, useRef, useState } from "react";
import { Nav } from "./Nav";
import { ThemeToggle } from "./ThemeToggle";
import { Wordmark } from "./Wordmark";
import { CursorControl } from "@/components/cursors/CursorControl";

/** The nav, sitting in its own stitched groove at the top of the page. */
export function Header() {
  const wrap = useRef(null);
  const [size, setSize] = useState(null);

  useLayoutEffect(() => {
    const box = wrap.current;
    const measure = () => setSize({ w: box.offsetWidth, h: box.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrap} className="relative shrink-0">
      {size ? <Groove {...size} /> : null}
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-8 pt-5 pb-6 sm:px-20 sm:pt-6 sm:pb-7 xl:px-8">
        <Wordmark />
        <div className="flex items-center gap-4">
          <Nav />
          <div className="flex items-center gap-0.5">
            <CursorControl />
            <ThemeToggle />
          </div>
        </div>
      </header>
    </div>
  );
}

// a sunken channel that curves down from the top edge, runs under the nav
// and climbs back up, with a running stitch sewn along it
function Groove({ w, h }) {
  const small = w < 640;
  const edge = small ? 8 : 14;
  const shoulder = small ? 18 : 56;
  const mid = shoulder / 2;
  const y = h - 4;
  const d = [
    `M${edge} -4`,
    `C${edge + mid} -4 ${edge + mid} ${y} ${edge + shoulder} ${y}`,
    `H${w - edge - shoulder}`,
    `C${w - edge - mid} ${y} ${w - edge - mid} -4 ${w - edge} -4`,
  ].join(" ");
  return (
    <svg aria-hidden="true" width={w} height={h} className="pointer-events-none absolute inset-0 overflow-visible">
      <path d={d} fill="none" className="stroke-line" strokeWidth="7" strokeLinecap="round" />
      <path d={d} fill="none" className="stroke-paper" strokeWidth="1" strokeLinecap="round" transform="translate(0 2.5)" />
      <path d={d} fill="none" className="stroke-stitch" strokeWidth="1.5" strokeDasharray="5 4.5" strokeLinecap="round" />
    </svg>
  );
}
