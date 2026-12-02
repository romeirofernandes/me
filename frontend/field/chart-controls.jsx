import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import GlideSelect from "./vendor/GlideSelect";
import SlingSlider from "./vendor/SlingSlider";
import { Button, buttonVariants } from "../src/components/ui/Button.jsx";
import { destinations } from "./places";

export function mountControls(s, guide, close) {
  for (const el of document.querySelectorAll(
    "header a,header button,#identity-dialog .identity-done,footer button,footer a,nav button,#expand,#instructions,#help-dialog button",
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
    return (
      <>
        <div className="map-field">
          <span>Destination</span>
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

// Outfit picker for the explorer card. Colours match the canvas and felt hat of each look.
const outfits = [
  ["Ranger", "#687455", "#8b7657"],
  ["Mountaineer", "#a75841", "#5e5145"],
  ["Naturalist", "#487a82", "#b6a583"],
  ["Navigator", "#4e628b", "#52646a"],
];
export function mountOutfit(el, initial) {
  const root = createRoot(el);
  const state = { index: initial };
  function Picker({ index }) {
    return (
      <GlideSelect
        options={outfits.map(([name, coat, hat]) => ({
          value: name,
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
