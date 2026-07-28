import React from "react";

export default function Background({ children, className = "" }) {
  return (
    <div className={`relative min-h-screen w-full ${className}`}>
      {/* Hide background gradients and separators on small screens */}
      <div
        className="absolute top-0 left-0 h-full hidden md:block light:hidden"
        style={{
          width: "calc(50% - 24rem)",
          background: `repeating-linear-gradient(
            140deg,
            rgba(255,255,255,0.06) 0px,
            rgba(255,255,255,0.06) 1px,
            transparent 1px,
            transparent 12px
          )`,
          willChange: "transform",
          zIndex: -10,
        }}
      />
      <div
        className="absolute top-0 h-full hidden md:block light:hidden"
        style={{
          left: "calc(50% + 24rem)",
          width: "calc(50% - 24rem)",
          background: `repeating-linear-gradient(
            140deg,
            rgba(255,255,255,0.06) 0px,
            rgba(255,255,255,0.06) 1px,
            transparent 1px,
            transparent 12px
          )`,
          willChange: "transform",
          zIndex: -10,
        }}
      />
      {/* Light mode background patterns */}
      <div
        className="absolute top-0 left-0 h-full hidden light:block md:light:block"
        style={{
          width: "calc(50% - 24rem)",
          background: `repeating-linear-gradient(
            140deg,
            rgba(0,0,0,0.05) 0px,
            rgba(0,0,0,0.05) 1px,
            transparent 1px,
            transparent 12px
          )`,
          willChange: "transform",
          zIndex: -10,
        }}
      />
      <div
        className="absolute top-0 h-full hidden light:block md:light:block"
        style={{
          left: "calc(50% + 24rem)",
          width: "calc(50% - 24rem)",
          background: `repeating-linear-gradient(
            140deg,
            rgba(0,0,0,0.05) 0px,
            rgba(0,0,0,0.05) 1px,
            transparent 1px,
            transparent 12px
          )`,
          willChange: "transform",
          zIndex: -10,
        }}
      />
      {/* Vertical separators */}
      <div className="pointer-events-none absolute top-0 h-full w-px bg-white/10 light:bg-black/10 hidden md:block" style={{ left: "calc(50% - 24rem)" }} />
      <div className="pointer-events-none absolute top-0 h-full w-px bg-white/10 light:bg-black/10 hidden md:block" style={{ left: "calc(50% + 24rem)" }} />
      {/* Main content */}
      <div className="relative flex justify-center">
        <div className="w-full max-w-3xl">{children}</div>
      </div>
    </div>
  );
}
