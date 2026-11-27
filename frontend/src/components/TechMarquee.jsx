import { useRef } from "react";
import { useInView } from "framer-motion";
import { techs } from "@/lib/techs";

const split = Math.ceil(techs.length / 2);
const topRow = techs.slice(0, split);
const bottomRow = techs.slice(split);

function TechList({ items, duplicate = false }) {
  return (
    <ul className="tech-list flex shrink-0 items-center" aria-hidden={duplicate || undefined}>
      {items.map(({ name, logo }) => (
        <li
          key={name}
          className="mx-2 flex items-center gap-2 whitespace-nowrap rounded-full border border-white/10 bg-black/30 px-6 py-2 text-sm font-medium leading-relaxed text-white"
        >
          <img src={logo} alt="" className="size-5 shrink-0 object-contain" width={20} height={20} loading="lazy" decoding="async" />
          {name}
        </li>
      ))}
    </ul>
  );
}

function MarqueeRow({ items, reverse, visible }) {
  return (
    <div className="tech-marquee flex h-12 w-full items-center overflow-hidden">
      <div className="tech-track flex w-max shrink-0" data-visible={visible} data-reverse={reverse || undefined}>
        <TechList items={items} />
        <TechList items={items} duplicate />
      </div>
    </div>
  );
}

export default function TechMarquee() {
  const ref = useRef(null);
  const visible = useInView(ref);

  return (
    <div ref={ref} className="relative z-10 mx-auto w-full space-y-3">
      <MarqueeRow items={topRow} visible={visible} />
      <MarqueeRow items={bottomRow} visible={visible} reverse />
    </div>
  );
}
