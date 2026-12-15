import { useEffect, useRef } from "react";
import { mountSky, SKY_HEIGHT, stillSky } from "@/vendor/ascii-sky/index.ts";
import { SKY_THEME, useTheme } from "@/lib/theme";

const ASSETS = "/ascii-sky/";

/**
 * The ASCII sky from unvalley/ascii-sky, painted across the top of the page.
 * Day, sunset and a starry night, following the page theme.
 */
export function Sky() {
  const theme = SKY_THEME[useTheme()];
  const canvasRef = useRef(null);
  const { background, imageRendering, opacity } = stillSky(theme, ASSETS);
  const skyRef = useRef(null);
  const themeRef = useRef(theme);

  useEffect(() => {
    const sky = mountSky(canvasRef.current, { theme: themeRef.current, assets: ASSETS });
    skyRef.current = sky;
    sky.ready.catch(() => {
      // The still image stays visible if the live sky can't load.
    });
    return () => {
      sky.stop();
      skyRef.current = null;
    };
  }, []);

  useEffect(() => {
    themeRef.current = theme;
    skyRef.current?.setTheme(theme);
  }, [theme]);

  return (
    <div aria-hidden="true" className="sky" style={{ height: SKY_HEIGHT }}>
      <div className="sky-frame">
        <canvas ref={canvasRef} />
        <div className="sky-still" style={{ background, imageRendering, "--still-opacity": opacity }} />
      </div>
    </div>
  );
}
