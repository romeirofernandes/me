// Shared motion language, the same one romeiro.dev uses.
export const EASE_OUT = [0.23, 1, 0.32, 1];
export const EASE_IN_OUT = [0.77, 0, 0.175, 1];
export const SPRING = { type: "spring", duration: 0.45, bounce: 0 };
export const SPRING_SOFT = { type: "spring", visualDuration: 0.5, bounce: 0.15 };

export const blurIn = (reduced, { y = 8, blur = 6 } = {}) => ({
  hidden: reduced ? { opacity: 0 } : { opacity: 0, y, filter: `blur(${blur}px)` },
  visible: { opacity: 1, y: 0, filter: "blur(0px)" },
});
