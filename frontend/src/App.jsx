import { useEffect } from "react";
import { bind } from "@/lib/cuelume";
import Landing from "./pages/Landing";

export default function App() {
  useEffect(() => {
    bind();
    if (import.meta.env.PROD) {
      import("@vercel/analytics").then(({ inject }) => inject()).catch(() => {
        // Analytics is optional.
      });
    }
  }, []);

  return window.location.pathname === "/" ? <Landing /> : null;
}
