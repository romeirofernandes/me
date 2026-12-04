import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import GlideSelect from "./vendor/GlideSelect";
import SlingSlider from "./vendor/SlingSlider";
import { Button, buttonVariants } from "../src/components/ui/Button.jsx";
import { destinations } from "./places";
import { cast } from "./explorer.js";

export function mountControls(s, guide, close) {
  for (const el of document.querySelectorAll(
    "header a,header button,#identity-dialog .identity-done,footer button,footer a,nav button,#expand,#instructions,#help-dialog .help-heading button,#help-dialog .sound-row button",
  )) {
    el.className = buttonVariants({
      variant: el.id === "action" ? "primary" : "secondary",
      size: "sm",
    });
  }
  const root = createRoot(document.querySelector("#map-controls"));
  const pins = [];
  function Controls({ selected }) {
    const [name, select] = useState(selected.name);
    const [speed, setSpeed] = useState(s.cruise);
    const options = [...destinations, ...pins],
      target = options.find((d) => d.name === name) || selected;
    // [ and ] step through destinations while the map is open.
    useEffect(() => {
      function step(e) {
        if (document.querySelector("#atlas").hidden || e.target.closest?.("input")) return;
        const by = e.code === "BracketRight" ? 1 : e.code === "BracketLeft" ? -1 : 0;
        if (!by) return;
        e.preventDefault();
        const at = options.findIndex((d) => d.name === name);
        select(options[(at + by + options.length) % options.length].name);
      }
      window.addEventListener("keydown", step);
      return () => window.removeEventListener("keydown", step);
    });
    return (
      <>
        <div className="map-field">
          <span>Destination · [ ]</span>
          <GlideSelect
            options={options.map((d) => d.name)}
            value={name}
            onChange={select}
            ariaLabel="Destination" placement="top" size="sm"
            surfaceColor="var(--surface)"
            highlightColor="var(--primary-tint)"
            textColor="var(--foreground)"
            accentColor="var(--primary)"
          />
        </div>
        <div className="map-field">
          <span>Journey speed</span>
          <SlingSlider
            formatValue={(v) => Math.round(2 + v * 0.12) + " m/s"}
            label="Journey speed"
            theme="dark"
            hint={false}
            defaultValue={((speed - 2) * 100) / 12}
            onChange={(v) => {
              s.cruise = Math.round(2 + v * 0.12);
              setSpeed(s.cruise);
            }}
          />
        </div>
        <div className="map-actions">
          <Button
            size="sm"
            data-key="KeyF"
            onClick={() => {
              guide(target);
              close();
            }}
          >
            Follow trail · F
          </Button>
          <Button
            size="sm"
            variant="secondary"
            data-key="KeyB"
            disabled={pins.includes(target)||s.seat===1}
            onClick={() => {
              s.trail = [];
              s.marker = null;
              s.route = target;
              close();
            }}
          >
            Fly by balloon · B
          </Button>
          <Button
            size="sm"
            variant="secondary"
            data-key="KeyC"
            onClick={() => {
              s.route = null;
              s.trail = [];
              s.marker = null;
              close();
            }}
          >
            Clear route · C
          </Button>
        </div>
      </>
    );
  }
  const show = (d) => root.render(<Controls key={d.name} selected={d} />);
  show(destinations[0]);
  return {
    pins,
    select(d) {
      if (!d) {
        return;
      }
      if (!destinations.includes(d) && !pins.includes(d)) pins.push(d);
      show(d);
    },
  };
}

// Character picker for the explorer card. Each swatch shows skin over coat colour.
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
const outfits = cast.map((c) => [c.name, hex(c.coat), hex(c.skin)]);
export function mountOutfit(el, initial, onPick) {
  const root = createRoot(el);
  const state = { index: initial };
  function Picker({ index }) {
    return (
      <GlideSelect
        options={outfits.map(([name, coat, hat]) => ({
          value: name,
          tag: String(outfits.findIndex(([n]) => n === name) + 1),
          label: (
            <span className="outfit-option">
              <span className="outfit-swatch" style={{ background: `linear-gradient(135deg, ${hat} 0 45%, ${coat} 45%)` }} />
              {name}
            </span>
          ),
        }))}
        value={outfits[index][0]}
        onChange={(name) => {
          state.index = outfits.findIndex(([n]) => n === name);
          root.render(<Picker index={state.index} />);
          onPick?.(state.index);
        }}
        ariaLabel="Outfit" size="md" menuWidth={200}
        surfaceColor="#ffffff0d"
        highlightColor="#ffffff1a"
        textColor="var(--foreground)"
        accentColor="#e3e3d8"
      />
    );
  }
  root.render(<Picker index={initial} />);
  return {
    get selectedIndex() { return state.index; },
    set selectedIndex(i) { state.index = i; root.render(<Picker index={i} />); },
  };
}

// The soundtrack picker drives the hidden select that the music player listens to.
export function mountSoundtrack(select, el) {
  const root = createRoot(el);
  const options = [...select.options].map((o) => {
    const [name, kind] = o.textContent.split(" · ");
    return { value: o.value, label: <span className="track-option">{name}<small>{kind}</small></span> };
  });
  function Picker() {
    const [value, setValue] = useState(select.value);
    return (
      <GlideSelect
        options={options}
        value={value}
        onChange={(v) => { setValue(v); select.value = v; select.dispatchEvent(new Event("change")); }}
        ariaLabel="Soundtrack" size="md" menuWidth={240} placement="top" align="right"
        surfaceColor="#ffffff0d"
        highlightColor="#ffffff1a"
        textColor="var(--foreground)"
        accentColor="#e3e3d8"
      />
    );
  }
  root.render(<Picker />);
}
