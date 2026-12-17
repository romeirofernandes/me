import { approach } from "./flight.js";
import { destinations, moorings } from "./places.js";
import { createRoot } from "react-dom/client";
import GlideSelect from "./vendor/GlideSelect";
import SlingSlider from "./vendor/SlingSlider";
import { Button } from "../src/components/ui/Button.jsx";
import { buttonVariants } from "../src/components/ui/button-variants.js";
import { cast } from "./cast.js";

export function mountControls(s, guide, close) {
  for (const el of document.querySelectorAll(
    "header a,header button,#identity-dialog .identity-done,footer button,footer a,nav button,#expand,#instructions,#help-dialog .help-heading button,#help-dialog #resume,#help-dialog .sound-row button",
  )) {
    // Keep the element's own classes, such as voice-toggle, alongside the button style.
    el.className = [buttonVariants({
      variant: el.matches("#action, header a, .identity-done") ? "primary" : "secondary",
      size: "sm",
    }), ...el.classList].join(" ");
  }
  let root;
  const pins = [];
  const dialog=document.querySelector("#map-dialog");
  const pads=destinations.filter(d=>d.collection);
  const choices=()=>s.flight?pads:[...destinations,...pins];
  let selected=destinations[0];

  // This dialog persists across selections. Keep one listener on the dialog
  // so the shortcuts are inactive when focus returns to the game.
  dialog.addEventListener("keydown",e=>{
    if(e.target.closest?.("input"))return;
    const by=e.code==="BracketRight"?1:e.code==="BracketLeft"?-1:0;
    if(!by)return;
    e.preventDefault();
    const options=choices();
    const at=options.indexOf(selected);
    show(options[(at+by+options.length)%options.length]);
  });

  function Controls({ target }) {
    const options=choices();
    return (
      <>
        <div className="map-field">
          <span>Destination<span className="key-hint"> · [ ]</span></span>
          <GlideSelect
            options={options.map((d) => d.name)}
            value={target.name}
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
            defaultValue={((s.cruise - 2) * 100) / 12}
            onChange={(v) => {
              s.cruise = Math.round(2 + v * 0.12);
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
  function show(target) {
    root ??= createRoot(document.querySelector("#map-controls"));
    selected=target;
    root.render(<Controls key={String(!!s.flight)} target={target} />);
  }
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
const outfits = cast.map(({name,coat,skin},index) => ({
  value: name,
  tag: String(index + 1),
  label: (
    <span className="outfit-option">
      <span className="outfit-swatch" style={{ background: `linear-gradient(135deg, ${hex(skin)} 0 45%, ${hex(coat)} 45%)` }} />
      {name}
    </span>
  ),
}));

export function mountOutfit(el, initial, onPick) {
  const root = createRoot(el);
  function show(index) {
    root.render(
      <GlideSelect
        options={outfits}
        value={outfits[index].value}
        onChange={name => onPick(outfits.findIndex(o => o.value === name))}
        ariaLabel="Outfit" size="md" placement="top" menuWidth={200}
        surfaceColor="#ffffff0d"
        highlightColor="#ffffff1a"
        textColor="var(--foreground)"
        accentColor="var(--foreground)"
      />
    );
  }
  show(initial);
  return show;
}
