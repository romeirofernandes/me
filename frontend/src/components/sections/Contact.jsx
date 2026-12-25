import { useId, useRef, useState } from "react";
import { AnimatePresence, m as Motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon";
import SentIcon from "@hugeicons/core-free-icons/SentIcon";
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon";
import { profile } from "@/content/profile";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { notify } from "@/lib/island";
import { useSound } from "@/components/sound/SoundProvider";
import { sendMessage } from "@/lib/contact";
import { EASE_OUT } from "@/lib/motion";

const LABELS = { idle: "Send", loading: "Sending…", sent: "Sent", error: "Retry" };

const FIELD =
  "w-full rounded-lg bg-background px-3.5 text-sm text-foreground ring-1 ring-inset ring-line outline-none transition-[box-shadow,background-color] duration-150 ease-out placeholder:text-faint-foreground hover:ring-line-strong focus-visible:bg-surface focus-visible:ring-primary focus-visible:shadow-[0_0_0_4px_var(--primary-tint)] read-only:opacity-70 [&:not(textarea)]:h-11";

export function Contact() {
  const id = useId();
  const play = useSound();
  const [status, setStatus] = useState("idle");
  const [copied, setCopied] = useState(false);
  const sending = useRef(false);
  const copyTimer = useRef(0);
  const isSending = status === "loading";

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
    } catch {
      window.location.href = `mailto:${profile.email}`;
      return;
    }
    play("notification.success");
    notify({ icon: Mail01Icon, text: "Email copied to clipboard" });
    setCopied(true);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 2400);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (sending.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const email = data.get("email").trim();
    const message = data.get("message").trim();
    if (!message) {
      const field = form.elements.namedItem("message");
      field.setCustomValidity("Enter a message.");
      field.reportValidity();
      return;
    }

    sending.current = true;
    setStatus("loading");
    try {
      await sendMessage({ email, message });
    } catch {
      setStatus("error");
      play("notification.error");
      return;
    } finally {
      sending.current = false;
    }

    form.reset();
    setStatus("sent");
    play("hero.complete");
    notify({ icon: Tick02Icon, text: "Message sent" });
  };

  return (
    <Section id="contact" label="Contact" title="Let's Connect">
      <div className="grid gap-8 sm:grid-cols-[1fr_1.15fr] sm:gap-10">
        <Reveal delay={0.05}>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Have an idea or want to collaborate? Drop a message and I'll get back to you soon.
          </p>
          <div className="mt-6 flex flex-col items-start gap-2">
            <Button variant="secondary" onClick={copyEmail} sound={null} className="group">
              <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} size={16} className={copied ? "text-emerald-500" : undefined} />
              {profile.email}
            </Button>
            <p className="font-mono text-[11px] text-faint-foreground">Click to copy</p>
          </div>
        </Reveal>

        <Reveal delay={0.12}>
          {/* Radii are concentric: 14px shell, 6px padding, 8px fields. */}
          <form
            aria-busy={isSending || undefined}
            onSubmit={handleSubmit}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) event.currentTarget.requestSubmit();
            }}
            className="flex flex-col gap-1.5 rounded-[14px] bg-surface p-1.5 shadow-card"
          >
            <label htmlFor={`${id}-email`} className="sr-only">Email</label>
            <input
              id={`${id}-email`}
              type="email"
              name="email"
              autoComplete="email"
              spellCheck={false}
              placeholder="Your email"
              readOnly={isSending}
              required
              className={FIELD}
            />
            <label htmlFor={`${id}-message`} className="sr-only">Message</label>
            <textarea
              id={`${id}-message`}
              name="message"
              rows={5}
              placeholder="Your message"
              readOnly={isSending}
              onInput={(event) => {
                event.currentTarget.setCustomValidity("");
                if (status !== "idle" && status !== "loading") setStatus("idle");
              }}
              required
              className={`${FIELD} min-h-32 resize-none py-3 leading-relaxed`}
            />
            <div className="flex items-center justify-between gap-3 pl-3">
              <p className="font-mono text-[11px] text-faint-foreground">
                {status === "error" ? (
                  <span className="text-rose-500">Couldn't send. Try again.</span>
                ) : (
                  <>
                    <kbd className="font-mono">⌘</kbd> + <kbd className="font-mono">Enter</kbd> to send
                  </>
                )}
              </p>
              <Button type="submit" aria-disabled={isSending || undefined} sound={null} className="overflow-hidden">
                <AnimatePresence mode="popLayout" initial={false}>
                  <Motion.span
                    key={status}
                    className="inline-flex items-center gap-1.5"
                    initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                    transition={{ duration: 0.22, ease: EASE_OUT }}
                  >
                    {status === "sent" ? <HugeiconsIcon icon={Tick02Icon} size={16} /> : status === "loading" ? <span className="load-spinner size-3.5" /> : <HugeiconsIcon icon={SentIcon} size={16} />}
                    {LABELS[status]}
                  </Motion.span>
                </AnimatePresence>
              </Button>
            </div>
            <p role="status" className="sr-only">
              {status === "sent" && "Message sent."}
              {status === "error" && "Couldn't send your message. Try again."}
              {isSending && "Sending your message."}
            </p>
          </form>
        </Reveal>
      </div>

    </Section>
  );
}
