import { useId, useRef, useState } from "react";
import { AnimatePresence, motion as Motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Copy01Icon, Mail01Icon, SentIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { profile } from "@/content/profile";
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea } from "@/components/ui/Field";
import { Reveal } from "@/components/ui/Reveal";
import { Toast } from "@/components/ui/Toast";
import { useSound } from "@/components/sound/SoundProvider";
import { sendMessage } from "@/lib/contact";
import { EASE_OUT } from "@/lib/motion";

const LABELS = { idle: "Send message", loading: "Sending…", sent: "Sent", error: "Try again" };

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
          <form aria-busy={isSending || undefined} className="flex flex-col gap-4 rounded-2xl bg-surface p-4 shadow-card sm:p-5" onSubmit={handleSubmit}>
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-email`}>Email</Label>
              <Input
                id={`${id}-email`}
                type="email"
                name="email"
                autoComplete="email"
                spellCheck={false}
                placeholder="you@domain.com"
                readOnly={isSending}
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-message`}>Message</Label>
              <Textarea
                id={`${id}-message`}
                name="message"
                rows={4}
                placeholder="What's on your mind?"
                readOnly={isSending}
                onInput={(event) => {
                  event.currentTarget.setCustomValidity("");
                  if (status !== "idle" && status !== "loading") setStatus("idle");
                }}
                required
              />
            </div>
            <Button type="submit" aria-disabled={isSending || undefined} sound={null} className="h-10 overflow-hidden">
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
            <p role="status" className="sr-only">
              {status === "sent" && "Message sent."}
              {status === "error" && "Couldn't send your message. Try again."}
              {isSending && "Sending your message."}
            </p>
            {status === "error" && <p className="-mt-1 text-[13px] text-rose-500">Couldn't send your message. Try again.</p>}
          </form>
        </Reveal>
      </div>

      <Toast show={copied} icon={<HugeiconsIcon icon={Mail01Icon} size={16} />}>
        Email copied to clipboard
      </Toast>
    </Section>
  );
}
