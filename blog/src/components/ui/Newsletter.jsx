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

function useSubscribe() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | subscribed | already | invalid | error

  async function submit(event) {
    event.preventDefault();
    if (state === "sending") return;
    if (!isEmail(email)) return setState("invalid");
    setState("sending");
    try {
      setState(await subscribe(email.trim()));
      setEmail("");
    } catch {
      setState("error");
    }
  }

  const change = (event) => {
    setEmail(event.target.value);
    if (state !== "sending") setState("idle");
  };

  return { email, state, change, submit };
}

function Form({ email, state, change, submit, className }) {
  const good = state === "subscribed" || state === "already";
  return (
    <>
      <form onSubmit={submit} className={cn("flex flex-col gap-2 sm:flex-row", className)} noValidate>
        <input
          type="email"
          value={email}
          onChange={change}
          placeholder="you@somewhere.com"
          aria-label="email address"
          aria-invalid={state === "invalid"}
          className="h-9 w-full rounded-[4px] border border-line bg-paper px-3 text-[0.95rem] outline-none transition-colors placeholder:text-faint focus:border-accent sm:flex-1"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="label h-9 shrink-0 rounded-[4px] border border-ink px-4 text-ink transition-[scale,background-color,color] duration-150 ease-(--ease-out) hover:bg-ink hover:text-paper active:scale-[0.97] disabled:opacity-60"
        >
          {state === "sending" ? "sending…" : "subscribe ↵"}
        </button>
      </form>
      <AnimatePresence mode="popLayout" initial={false}>
        {MESSAGES[state] && (
          <m.p
            key={state}
            role="status"
            initial={{ opacity: 0, y: -4, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 4, filter: "blur(3px)" }}
            transition={SPRING}
            className={cn("label mt-2.5", good ? "text-accent" : "text-muted")}
          >
            {MESSAGES[state]}
          </m.p>
        )}
      </AnimatePresence>
    </>
  );
}

/** The boxed sign-up at the end of a post. */
/** The sign-up form that sits in the footer. */
export function NewsletterInline({ className }) {
  const form = useSubscribe();
  return (
    <section className={className} aria-labelledby="newsletter-inline-title">
      <p id="newsletter-inline-title" className="label text-faint">
        newsletter <span className="text-line-strong">·</span> one email per post, no spam
      </p>
      <Form {...form} className="mt-3" />
    </section>
  );
}
