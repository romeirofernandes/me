// Gives the page's buttons the portfolio's button styles (the top bar and calls large, the rest
// small), and shows focus rings only once someone starts moving through them with Tab.

import { buttonVariants } from "../src/components/ui/button-variants.js";

export function styleButtons() {
  const flightButton = buttonVariants({ variant: "secondary", size: "sm" });
  for (const control of document.querySelectorAll("button, .back")) {
    const style = control.matches(".back, nav button, .call, #room-copy")
      ? buttonVariants({ variant: control.matches("#portfolio, .call") ? "primary" : "secondary", size: "md" })
      : flightButton;
    control.classList.add(...style.split(" "));
  }
  // Keyboard users still get focus rings, but only once they press Tab.
  addEventListener("keydown", (e) => {
    if (e.key === "Tab") document.documentElement.dataset.tabbing = "";
  }, true);
  addEventListener("pointerdown", () => delete document.documentElement.dataset.tabbing, true);
}
