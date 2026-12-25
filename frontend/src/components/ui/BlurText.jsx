import { m as Motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/motion";

/** Reveals text word by word, each word coming out of a soft blur. */
export function BlurText({ text, delay = 0 }) {
  const reduced = useReducedMotion();
  const words = text.split(" ");

  return (
    <Motion.span
      aria-label={text}
      initial="hidden"
      animate="visible"
      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08, delayChildren: delay } } }}
    >
      {words.map((word, index) => (
        <Motion.span
          key={`${word}-${index}`}
          aria-hidden="true"
          className="inline-block"
          variants={{
            hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(10px)" },
            visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE_OUT } },
          }}
        >
          {word}
          {index < words.length - 1 && " "}
        </Motion.span>
      ))}
    </Motion.span>
  );
}
