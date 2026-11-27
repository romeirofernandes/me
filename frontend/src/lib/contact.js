export async function sendMessage(message) {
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
    const { saveMessage } = await import("./contact-fallback");
    await saveMessage(message);
  }
}
