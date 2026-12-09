import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import { getDatabase, ref, set, onValue, remove, onDisconnect } from "firebase/database";
import { app } from "@/lib/firebase";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

// Other readers' cursors on the same page, over firebase realtime database.
// Only a position, a colour and a city-level place leave the browser.
const COLORS = ["#3D63FF", "#FF6B6B", "#12A594", "#E5A000", "#A25DDC", "#E2558D", "#3E9B4F", "#F76B15"];
const STALE_MS = 60_000;
const KEY = "cursors";
const countries = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

const me = {
  id: `user-${Math.random().toString(36).slice(2, 11)}`,
  color: COLORS[Math.floor(Math.random() * COLORS.length)],
};

function usePlace(enabled) {
  const [place, setPlace] = useState(null);
  useEffect(() => {
    if (!enabled || place) return;
    fetch("https://ipinfo.io/json?token=66b09d2d289b40")
      .then((res) => res.json())
      .then((data) => setPlace([data.city, countries?.of(data.country) ?? data.country].filter(Boolean).join(", ")))
      .catch(() => setPlace("somewhere"));
  }, [enabled, place]);
  return place;
}

export default function LiveCursors() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== "off";
    } catch {
      return true;
    }
  });
  const [others, setOthers] = useState({});
  const { pathname } = useLocation();
  const place = usePlace(enabled);
  const last = useRef(0);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, enabled ? "on" : "off");
    } catch {
      /* fine */
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !place || matchMedia("(pointer: coarse)").matches) return;
    const db = getDatabase(app);
    const room = `cursors/${pathname.replace(/\//g, "_")}`;
    const mine = ref(db, `${room}/${me.id}`);
    onDisconnect(mine).remove();

    const stop = onValue(ref(db, room), (snapshot) => {
      const now = Date.now();
      const live = Object.entries(snapshot.val() ?? {}).filter(([id, c]) => id !== me.id && now - (c.timestamp ?? 0) < STALE_MS);
      setOthers(Object.fromEntries(live));
    });

    const onMove = (event) => {
      const now = Date.now();
      if (now - last.current < 50) return;
      last.current = now;
      set(mine, {
        x: (event.clientX / innerWidth) * 100,
        y: (event.clientY / innerHeight) * 100,
        color: me.color,
        place,
        timestamp: now,
      });
    };
    addEventListener("pointermove", onMove);
    return () => {
      removeEventListener("pointermove", onMove);
      stop();
      remove(mine);
      setOthers({});
    };
  }, [enabled, place, pathname]);

  return (
    <>
      <button
        type="button"
        onClick={() => setEnabled((v) => !v)}
        aria-pressed={enabled}
        aria-label={enabled ? "hide other readers' cursors" : "show other readers' cursors"}
        className="group fixed right-4 bottom-4 z-40 hidden size-10 place-items-center rounded-full border border-line bg-surface text-muted shadow-card transition-[transform,color] duration-200 ease-(--ease-out) hover:text-accent active:scale-90 [@media(pointer:fine)]:grid xl:right-6 xl:bottom-6"
      >
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
          <path d="M4 3v12.5l3.6-3.4h5.6L4 3Z" strokeLinejoin="round" />
          <path
            d="M2.5 17.5 17.5 2.5"
            strokeLinecap="round"
            className="transition-[stroke-dashoffset] duration-300 ease-(--ease-out)"
            style={{ strokeDasharray: 22, strokeDashoffset: enabled ? 22 : 0 }}
          />
        </svg>
        <span className="label pointer-events-none absolute right-12 rounded-sm bg-surface px-1.5 py-0.5 whitespace-nowrap text-ink opacity-0 shadow-card transition-opacity group-hover:opacity-100">
          {enabled ? "hide cursors" : "show cursors"}
        </span>
      </button>
      <AnimatePresence>
        {Object.entries(others).map(([id, cursor]) => (
          <m.div
            key={id}
            className="pointer-events-none fixed top-0 left-0 z-30"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1, left: `${cursor.x}%`, top: `${cursor.y}%` }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ ...SPRING, left: { duration: 0.12, ease: "linear" }, top: { duration: 0.12, ease: "linear" } }}
          >
            <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 3v12.5l3.6-3.4h5.6L4 3Z" fill={cursor.color} stroke="white" strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
            {cursor.place && (
              <span
                className={cn("label absolute top-4 left-4 rounded-full px-2 py-0.5 whitespace-nowrap text-white shadow-card")}
                style={{ backgroundColor: cursor.color }}
              >
                {cursor.place}
              </span>
            )}
          </m.div>
        ))}
      </AnimatePresence>
    </>
  );
}
