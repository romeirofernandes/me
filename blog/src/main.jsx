import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles/index.css";

// Draw once the page's two fonts are in (they're preloaded, so usually right
// away), so the first frame is the real one and nothing reflows as they swap
// in. A slow connection waits at most a moment (the sheet is already on screen,
// drawn by index.html), then gets the fallbacks.
const fonts = document.fonts
  ? Promise.all(['400 1em "Departure Mono"', '400 1em "Newsreader Variable"'].map((f) => document.fonts.load(f)))
  : Promise.resolve();
const render = () =>
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
Promise.race([fonts, new Promise((r) => setTimeout(r, 600))])
  .catch(() => {})
  .then(render);
