import { useState } from "react";
import { AnimatePresence, m } from "motion/react";
import { isEmail, subscribe } from "@/lib/newsletter";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";

const MESSAGES = {
  subscribed: "you're in. i'll write when there's something worth reading.",
  already: "you're already on the list - nothing to do here.",
  invalid: "that doesn't look like an email.",
  error: "something broke on my end. try again in a bit?",
};

export function Newsletter({ className }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | subscribed | already | invalid | error

  async function submit(event) {
    event.preventDefault();
    if (!isEmail(email)) return setState("invalid");
    setState("sending");
    try {
      setState(await subscribe(email.trim()));
      setEmail("");
    } catch {
      setState("error");
    }
  }

  const message = MESSAGES[state];
  const good = state === "subscribed" || state === "already";

  return (
    <section className={cn("rounded-lg border border-line bg-surface", className)} aria-labelledby="newsletter-title">
      <div className="flex items-baseline gap-4 border-b border-line px-4 py-3">
        <span className="label w-8 text-faint">in:</span>
        <h2 id="newsletter-title" className="label text-ink">
          want the next one in your inbox?
        </h2>
      </div>
      <div className="flex gap-4 px-4 py-4">
        <span className="label w-8 pt-2.5 text-faint">out:</span>
        <div className="flex-1">
          <p className="text-ink-soft">no spam, no noise. one email when a new post goes up, that's it.</p>
          <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row" noValidate>
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (state !== "sending") setState("idle");
              }}
              placeholder="you@somewhere.com"
              aria-label="email address"
              aria-invalid={state === "invalid"}
              className="h-9 w-full rounded-[4px] sm:flex-1 border border-line bg-paper px-3 text-[0.95rem] outline-none transition-colors placeholder:text-faint focus:border-accent"
            />
            <button
              type="submit"
              disabled={state === "sending"}
              className="label h-9 rounded-[4px] border border-ink px-4 text-ink transition-[transform,background-color,color] duration-150 ease-(--ease-out) hover:bg-ink hover:text-paper active:scale-[0.97] disabled:opacity-60"
            >
              {state === "sending" ? "sending…" : "subscribe ↵"}
            </button>
          </form>
          <AnimatePresence mode="popLayout" initial={false}>
            {message && (
              <m.p
                key={state}
                role="status"
                initial={{ opacity: 0, y: -4, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 4, filter: "blur(3px)" }}
                transition={SPRING}
                className={cn("label mt-3", good ? "text-accent" : "text-muted")}
              >
                {message}
              </m.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
