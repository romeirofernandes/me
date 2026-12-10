import { useSyncExternalStore } from "react";

// Phones get the plain page: no pond, no stones, the browser's own scrolling.
// Narrow screens, plus phones turned on their side (short and touch).
const PHONE = "(max-width: 639px), (pointer: coarse) and (max-height: 500px)";

const subscribe = (cb) => {
  const query = matchMedia(PHONE);
  query.addEventListener("change", cb);
  return () => query.removeEventListener("change", cb);
};

export const usePhone = () => useSyncExternalStore(subscribe, () => matchMedia(PHONE).matches, () => false);
