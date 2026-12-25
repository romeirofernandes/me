import { use, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, m, useSpring } from "motion/react";
import { getDatabase, ref, set, onValue, remove, onDisconnect } from "firebase/database";
import { app } from "@/lib/firebase";
import { COLORS, placeOnce, useCursorPrefs } from "@/lib/cursors";
import { CursorTag } from "./CursorTag";

// Other readers' cursors on the same page, over firebase realtime database.
// Only a position, a colour and a name tag (or a city) leave the browser.
const STALE_MS = 60_000;
const me = {
  id: `user-${Math.random().toString(36).slice(2, 11)}`,
  color: COLORS[Math.floor(Math.random() * COLORS.length)],
};

export default function LiveCursors() {
  const { enabled } = useCursorPrefs();
  const [fine] = useState(() => matchMedia("(pointer: fine)").matches);
  return enabled && fine ? <Room /> : null;
}

function Room() {
  const place = use(placeOnce());
  const { name } = useCursorPrefs();
  const { pathname } = useLocation();
  const [others, setOthers] = useState({});
  const label = useRef(place);
  useEffect(() => {
    label.current = name.trim() || place;
  }, [name, place]);

  useEffect(() => {
    const db = getDatabase(app);
    const room = `cursors/${pathname.replace(/\//g, "_")}`;
    const mine = ref(db, `${room}/${me.id}`);
    const stopConnection = onValue(ref(db, ".info/connected"), (snapshot) => {
      if (snapshot.val()) onDisconnect(mine).remove();
    });

    const stop = onValue(ref(db, room), (snapshot) => {
      const now = Date.now();
      const live = Object.entries(snapshot.val() ?? {}).filter(([id, c]) => id !== me.id && now - (c.timestamp ?? 0) < STALE_MS);
      setOthers(Object.fromEntries(live));
    });

    let last = 0;
    const onMove = (event) => {
      const now = Date.now();
      if (now - last < 50) return;
      last = now;
      set(mine, {
        x: (event.clientX / innerWidth) * 100,
        y: (event.clientY / innerHeight) * 100,
        color: me.color,
        place: label.current,
        timestamp: now,
      });
    };
    addEventListener("pointermove", onMove);
    return () => {
      removeEventListener("pointermove", onMove);
      stopConnection();
      stop();
      remove(mine);
      setOthers({});
    };
  }, [pathname]);

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {Object.entries(others).map(([id, cursor]) => (
          <Cursor key={id} cursor={cursor} />
        ))}
      </AnimatePresence>
    </div>
  );
}

// springs on transform, so the cursor glides between the 20 updates a second
function Cursor({ cursor }) {
  const x = useSpring((cursor.x / 100) * innerWidth, { stiffness: 500, damping: 40 });
  const y = useSpring((cursor.y / 100) * innerHeight, { stiffness: 500, damping: 40 });
  useEffect(() => {
    x.set((cursor.x / 100) * innerWidth);
    y.set((cursor.y / 100) * innerHeight);
  }, [cursor.x, cursor.y, x, y]);
  return (
    <m.div
      className="absolute top-0 left-0"
      style={{ x, y }}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.5 }}
    >
      <CursorTag color={cursor.color} label={cursor.place} />
    </m.div>
  );
}
