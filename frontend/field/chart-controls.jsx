import { approach } from "./flight.js";
import { moorings } from "./places.js";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import GlideSelect from "./vendor/GlideSelect";
import SlingSlider from "./vendor/SlingSlider";
import { Button } from "../src/components/ui/Button.jsx";
import { buttonVariants } from "../src/components/ui/button-variants.js";
import { destinations } from "./places";
import { cast } from "./cast.js";

export function mountControls(s, guide, close) {
  for (const el of document.querySelectorAll(
    "header a,header button,#identity-dialog .identity-done,footer button,footer a,nav button,#expand,#instructions,#help-dialog .help-heading button,#help-dialog #resume,#help-dialog .sound-row button",
  )) {
    // Keep the element's own classes, such as voice-toggle, alongside the button style.
    el.className = [buttonVariants({
      variant: el.id === "action" ? "primary" : "secondary",
      size: "sm",
    }), ...el.classList].join(" ");
  }
  const root = createRoot(document.querySelector("#map-controls"));
  const pins = [];
  function Controls({ selected }) {
    const name=selected.name;
    const [speed, setSpeed] = useState(s.cruise);
    const options=s.flight?destinations.filter(d=>d.collection):[...destinations,...pins];
    const target=selected;
    // [ and ] step through destinations while the map is open.
    useEffect(() => {
      function step(e) {
        if (document.querySelector("#atlas").hidden || e.target.closest?.("input")) return;
        const by = e.code === "BracketRight" ? 1 : e.code === "BracketLeft" ? -1 : 0;
        if (!by) return;
        e.preventDefault();
        const at = options.findIndex((d) => d.name === name);
        show(options[(at + by + options.length) % options.length]);
      }
      window.addEventListener("keydown", step);
      return () => window.removeEventListener("keydown", step);
    });
    return (
      <>
        <div className="map-field">
          <span>Destination<span className="key-hint"> · [ ]</span></span>
          <GlideSelect
            options={options.map((d) => d.name)}
            value={name}
            onChange={value=>show(options.find(d=>d.name===value))}
            ariaLabel="Destination" placement="top" size="sm"
            surfaceColor="var(--surface)"
            highlightColor="var(--primary-tint)"
            textColor="var(--foreground)"
            accentColor="var(--primary)"
          />
        </div>
        {s.flight ? <div className="map-actions">
          <Button size="sm" data-key="KeyE" aria-keyshortcuts="E" onClick={()=>{
            approach(s,moorings.find(p=>p.house.name===target.name));
            close();
          }}>Land at {target.name}</Button>
        </div> : <>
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
            data-key="KeyF" aria-keyshortcuts="F"
            onClick={() => {
              guide(target);
              close();
            }}
          >
            Follow trail
          </Button>
          <Button
            size="sm"
            variant="secondary"
            data-key="KeyB" aria-keyshortcuts="B"
            disabled={pins.includes(target)||s.seat===1}
            onClick={() => {
              s.trail = [];
              s.marker = null;
              s.route = target;
              close();
            }}
          >
            Fly by balloon
          </Button>
          <Button
            size="sm"
            variant="secondary"
            data-key="KeyC" aria-keyshortcuts="C"
            onClick={() => {
              s.route = null;
              s.trail = [];
              s.marker = null;
              close();
            }}
          >
            Clear route
          </Button>
        </div>
      </>}
      </>
    );
  }
  const show = (d) => root.render(<Controls key={String(!!s.flight)} selected={d} />);
  show(destinations[0]);
  return {
    pins,
    reset(){show(destinations[0])},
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
        ariaLabel="Outfit" size="md" placement="top" menuWidth={200}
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
