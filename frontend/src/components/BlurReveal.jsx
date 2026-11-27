import { motion as Motion } from "motion/react";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { EASE_OUT } from "@/lib/ease";

// Text stagger follows Spell UI's Blur Reveal (https://spell.sh/r/blur-reveal.json).
export default function BlurReveal({
  children,
  className,
  delay = 0,
  speedReveal = 1.5,
  speedSegment = 0.5,
  trigger = true,
  onAnimationComplete,
  onAnimationStart,
  as = "p",
  style,
  inView = false,
}) {
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const Tag = Motion[as];

  if (!trigger) return null;
  if (reducedMotion) return <Tag className={className} style={style}>{children}</Tag>;

  const characterVariants = {
    hidden: { opacity: 0, filter: "blur(8px)", transform: "translateY(6px)" },
    visible: {
      opacity: 1,
      filter: "blur(0px)",
      transform: "translateY(0px)",
      transition: { duration: 0.3 / speedSegment, ease: EASE_OUT },
    },
  };

  return (
    <Tag
      className={className}
      style={style}
      initial="hidden"
      animate={inView ? undefined : "visible"}
      whileInView={inView ? "visible" : undefined}
      viewport={inView ? { once: true } : undefined}
      variants={{ visible: { transition: { staggerChildren: 0.03 / speedReveal, delayChildren: delay } } }}
      onAnimationStart={onAnimationStart}
      onAnimationComplete={onAnimationComplete}
    >
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {children.split(/(\s+)/).map((word, index) => (
          /^\s+$/.test(word) ? word : (
            <span key={index} className="inline-block whitespace-nowrap">
              {Array.from(word).map((character, offset) => (
                <Motion.span
                  key={offset}
                  className="inline-block"
                  variants={characterVariants}
                >
                  {character}
                </Motion.span>
              ))}
            </span>
          )
        ))}
      </span>
    </Tag>
  );
}
