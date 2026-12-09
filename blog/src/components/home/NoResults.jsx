import { useState } from "react";
import { m } from "motion/react";

const quotes = [
  ["i spent 36 hours at a hackathon with no wifi and still found more than this search.", "probably"],
  ["this blog post doesn't exist. much like my sleep schedule during BNB 25.", "definitely"],
  ["you won't find that here. but you will find a 2nd place trophy from college and a lot of regret.", "humbly"],
  ["searching for something that isn't here? bold of you to assume i write consistently.", "honestly"],
  ["that post doesn't exist. neither does my motivation to write it, apparently.", "transparently"],
  ["i qualified for finals with 550 teams watching. you couldn't find one blog post.", "competitively"],
  ["no results. just like my FPL team every gameweek.", "painfully"],
  ["you searched for nothing and found nothing. at least the wifi at SUNHACKS was honest about being useless.", "reflectively"],
];

export function NoResults() {
  const [[text, how]] = useState(() => [quotes[Math.floor(Math.random() * quotes.length)]]);
  return (
    <m.figure
      initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      className="mx-auto max-w-md py-20 text-center"
    >
      <p className="label text-faint">0 results</p>
      <blockquote className="mt-4 text-xl leading-snug text-ink-soft italic">“{text}”</blockquote>
      <figcaption className="label mt-4 text-faint">romeiro, {how}</figcaption>
    </m.figure>
  );
}
