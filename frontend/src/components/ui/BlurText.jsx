import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/motion";

/** Reveals text word by word, each word coming out of a soft blur. */
export function BlurText({ as = "span", text, delay = 0, stagger = 0.08, className }) {
  const reduced = useReducedMotion();
  const Component = motion[as];
  const words = text.split(" ");

  return (
    <Component
      className={className}
      aria-label={text}
      initial="hidden"
      animate="visible"
      variants={{ hidden: {}, visible: { transition: { staggerChildren: stagger, delayChildren: delay } } }}
    >
      {words.map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          aria-hidden="true"
          className="inline-block will-change-[filter,transform]"
          variants={{
            hidden: reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: "blur(10px)" },
            visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.7, ease: EASE_OUT } },
          }}
        >
          {word}
          {index < words.length - 1 && " "}
        </motion.span>
      ))}
    </Component>
  );
}
