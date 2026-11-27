import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { play } from "@/lib/cuelume";

const FIELD_CLASS = "border-slate-500 bg-slate-950/80 text-white focus-visible:outline-white read-only:opacity-75";

async function sendMessage(message) {
  try {
    const { default: emailjs } = await import("@emailjs/browser");
    await emailjs.send(
      import.meta.env.VITE_EMAILJS_SERVICE_ID,
      import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
      {
        from_email: message.email,
        name: message.email,
        message: message.message,
        time: new Date().toLocaleString(),
      },
      import.meta.env.VITE_EMAILJS_PUBLIC_KEY,
    );
  } catch {
    const { saveMessage } = await import("@/lib/contact-fallback");
    await saveMessage(message);
  }
}

export default function ContactSection() {
  const id = useId();
  const [status, setStatus] = useState(null);
  const sending = useRef(false);
  const isSending = status === "loading";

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
      play("error");
      return;
    } finally {
      sending.current = false;
    }

    form.reset();
    setStatus("sent");
    play("success");
  };

  return (
    <div className="relative z-10 isolate flex w-full max-w-2xl flex-col items-center justify-center rounded-xl border border-white/10 bg-[var(--glass-bg)] p-4 shadow-xl backdrop-blur-xl sm:p-6 md:p-8">
      <section id="contact" className="flex w-full flex-col items-start justify-between gap-8 md:flex-row">
        <div className="min-w-0 flex-1 text-left">
          <h2 className="mb-2 text-lg font-semibold text-white/90 sm:text-xl">Let's Connect</h2>
          <p className="text-sm text-white/60">Have an idea or want to collaborate? <br />Drop a message and I'll get back to you soon.</p>
        </div>
        <div className="flex w-full min-w-0 flex-1 flex-col items-start md:items-end">
          <div className="w-full sm:max-w-xs">
            <form aria-busy={isSending || undefined} className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <div className="grid gap-2">
                <label htmlFor={`${id}-email`} className="text-sm font-medium text-white">Email</label>
                <Input
                  id={`${id}-email`}
                  className={FIELD_CLASS}
                  type="email"
                  name="email"
                  autoComplete="email"
                  spellCheck={false}
                  readOnly={isSending}
                  required
                />
              </div>
              <div className="grid gap-2">
                <label htmlFor={`${id}-message`} className="text-sm font-medium text-white">Message</label>
                <Textarea
                  id={`${id}-message`}
                  className={FIELD_CLASS}
                  name="message"
                  rows={4}
                  readOnly={isSending}
                  onInput={(event) => event.currentTarget.setCustomValidity("")}
                  required
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="min-h-11 bg-white text-slate-950 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-disabled:cursor-wait aria-disabled:opacity-75"
                aria-disabled={isSending || undefined}
                data-cuelume-press
                data-cuelume-release
              >
                {isSending ? "Sending…" : "Send"}
              </Button>
            </form>
            <p role="status" className={`text-sm ${status === "error" ? "text-rose-200" : "text-white/90"}`}>
              {status === "sent" && <span className="mt-3 block">Message sent.</span>}
              {status === "error" && <span className="mt-3 block">Couldn’t send your message. Try again.</span>}
              {isSending && <span className="sr-only">Sending your message.</span>}
            </p>
          </div>
          <span className="mt-4 text-xs text-white/50">theromeirofernandes@gmail.com</span>
        </div>
      </section>
    </div>
  );
}
