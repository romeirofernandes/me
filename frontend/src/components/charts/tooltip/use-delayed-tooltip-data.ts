import { useEffect, useState } from "react";

// Bridge the gaps between cells so the existing tooltip can move to the next one.
export function useDelayedTooltipData<T>(data: T | null) {
  const [display, setDisplay] = useState(data);
  if (data !== null && data !== display) setDisplay(data);
  useEffect(() => {
    if (data !== null || display === null) return;
    const timer = setTimeout(() => setDisplay(null), 120);
    return () => clearTimeout(timer);
  }, [data, display]);
  return display;
}
