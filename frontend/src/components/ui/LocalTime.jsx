import { useEffect, useState } from "react";
import "slot-text/style.css";
import { SlotText } from "slot-text/react";
import { getStatus } from "@/content/profile";

const SLOT = { direction: "up" };

// Minutes between my time zone and the visitor's.
function offsetFrom(timeZone) {
  const now = new Date();
  const mine = new Date(now.toLocaleString("en-US", { timeZone }));
  const theirs = new Date(now.toLocaleString("en-US"));
  return Math.round((mine - theirs) / 60000);
}

function formatGap(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}h`, m && `${m}m`].filter(Boolean).join(" ");
}

function gapLine(offset) {
  if (offset === 0) return "Same time zone as you. Hi, neighbour.";
  const gap = formatGap(Math.abs(offset));
  return offset > 0
    ? `I'm ${gap} ahead of you, so hello from the future.`
    : `I'm ${gap} behind you, still catching up.`;
}

function bombayNow(timeZone) {
  // Re-anchor "now" to Bombay so the status matches my day, not the visitor's.
  return new Date(new Date().toLocaleString("en-US", { timeZone }));
}

export function LocalTime({ timeZone }) {
  const [now, setNow] = useState(() => bombayNow(timeZone));
  const [offset] = useState(() => offsetFrom(timeZone));

  useEffect(() => {
    let interval;
    const sync = () => {
      clearInterval(interval);
      if (document.hidden) return;
      setNow(bombayNow(timeZone));
      interval = setInterval(() => setNow(bombayNow(timeZone)), 1000);
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [timeZone]);

  const pad = (n) => String(n).padStart(2, "0");
  const hours = now.getHours() % 12 || 12;
  const digits = `${pad(hours)}${pad(now.getMinutes())}`;
  const meridiem = now.getHours() < 12 ? "AM" : "PM";

  return (
    <span className="flex flex-col gap-1.5">
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="relative flex size-1.5">
          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/60 [animation-duration:2.4s]" />
          <span className="relative size-1.5 rounded-full bg-emerald-500" />
        </span>
        <time className="tabular-nums text-foreground" aria-label={`${hours}:${pad(now.getMinutes())} ${meridiem} in Bombay`}>
          <span aria-hidden="true" className="inline-flex">
            <SlotText text={digits[0]} options={SLOT} />
            <SlotText text={digits[1]} options={SLOT} />
            <span className="px-px opacity-50">:</span>
            <SlotText text={digits[2]} options={SLOT} />
            <SlotText text={digits[3]} options={SLOT} />
            <span className="ml-1">{meridiem}</span>
          </span>
        </time>
      </span>
      <span className="text-faint-foreground">{getStatus(now)}</span>
    </span>
    <span className="pl-3.5 text-faint-foreground">{gapLine(offset)}</span>
    </span>
  );
}
