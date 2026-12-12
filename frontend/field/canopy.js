import { course } from "./places.js";
import { nearestPad } from "./flight.js";

// A single vector overlay stays sharp independently of the WebGL resolution.
export function mountCanopy(canvas) {
  const frame=document.createElement("div");
  frame.id="canopy";
  frame.hidden=true;
  frame.setAttribute("aria-hidden","true");
  frame.innerHTML=`
    <svg width="100%" height="100%" viewBox="0 0 1400 800" preserveAspectRatio="none">
      <defs>
        <linearGradient id="alloy" x2="0" y2="1">
          <stop stop-color="#8a9aab"/><stop offset=".22" stop-color="#334253"/>
          <stop offset=".4" stop-color="#16232f"/><stop offset="1" stop-color="#060d15"/>
        </linearGradient>
        <linearGradient id="visor" x2="0" y2="1">
          <stop stop-color="#257797" stop-opacity=".26"/><stop offset=".55" stop-color="#215073" stop-opacity="0"/>
          <stop offset=".89" stop-color="#15334b" stop-opacity=".3"/>
        </linearGradient>
        <path id="arch" d="M-50 810 Q-10 115 299 10 Q700 -116 1101 10 Q1410 115 1450 810"/>
        <path id="dash" d="M-20 718 L373 690 450 632 Q700 607 950 632 L1027 690 1420 718 V820 H-20Z"/>
        <g id="console">
          <path d="M22 744L367 716 407 734V830H22Z" fill="#131b25" stroke="#465263" stroke-width="3"/>
          <g stroke="#526172" stroke-width="3" fill="#0b1016">
            <circle cx="338" cy="787" r="49"/><circle cx="226" cy="795" r="45"/>
            <circle cx="118" cy="803" r="40"/>
          </g>
          <g fill="none" stroke="#b7c9c7" stroke-width="5">
            <circle cx="338" cy="787" r="39" stroke-dasharray="2 7"/>
            <circle cx="226" cy="795" r="35" stroke-dasharray="2 6"/>
            <circle cx="118" cy="803" r="30" stroke-dasharray="2 5"/>
          </g>
          <path d="M338 787l-19 -25M226 795l12 -26M118 803l-5 -22" stroke="#f78a40" stroke-width="3"/>
          <path d="M451 696V784" stroke="#678376" stroke-width="12" stroke-dasharray="6 8"/>
          <path d="M452 697V733" stroke="#96ffd6" stroke-width="11" stroke-dasharray="6 8"/>
          <path d="M486 643H676" stroke="#212b34" stroke-width="6" stroke-dasharray="3 5"/>
          <path d="M54 730L306 709" stroke="#2a333c" stroke-width="8"/>
        </g>
      </defs>
      <rect width="1400" height="800" fill="url(#visor)"/>
      <g fill="none">
        <use href="#arch" stroke="#101622" stroke-width="48"/>
        <use href="#arch" stroke="url(#alloy)" stroke-width="35"/>
        <use href="#arch" stroke="#83929f" stroke-width="4" stroke-dasharray="4 48"/>
      </g>
      <use href="#dash" fill="url(#alloy)" stroke="#0e1520" stroke-width="6"/>
      <use href="#dash" fill="none" stroke="#95a8b9" stroke-width="2"/>
      <path d="M424 820V698L469 660H931L976 698V820" fill="#0d151d" stroke="#44505e" stroke-width="5"/>
      <use href="#console"/><use href="#console" transform="translate(1400 0) scale(-1 1)"/>
      <rect x="501" y="681" width="398" height="111" rx="10" fill="#081e22" stroke="#344652" stroke-width="3"/>
      <g fill="#95ffce" font-family="monospace" font-size="17" text-anchor="middle">
        <text x="573" y="714">SPEED</text><text x="700" y="714">HDG</text><text x="827" y="714">ALT</text>
        <text id="air-data" x="700" y="762" font-size="32" xml:space="preserve"></text>
      </g>
    </svg>
    <svg class="flight-glass" viewBox="0 0 320 216">
      <path d="M22 214L7 46 39 2H281L313 46 298 214" fill="#143c4240" stroke="#d1faff66" stroke-width="2"/>
      <g fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M135 108H153 M167 108H185 M160 93V101"/><circle cx="160" cy="108" r="7"/>
        <g id="bank-scale"><path d="M44 108H108 M212 108H276 M67 76H108 M212 76H253 M78 44H108 M212 44H242"/>
          <path stroke-dasharray="6 4" d="M67 140H108 M212 140H253 M78 172H108 M212 172H242"/></g>
      </g>
      <text id="pad-bearing" x="160" y="198" fill="currentColor" font-size="13" text-anchor="middle"/>
    </svg>`;
  canvas.after(frame);
  const scale=frame.querySelector("#bank-scale"), data=frame.querySelector("#air-data");
  const bearing=frame.querySelector("#pad-bearing");
  const digits=x=>String(Math.round(x)).padStart(3,"0");
  return s=>{
    frame.hidden=!(s.flight && s.first);
    if(frame.hidden)return;
    const f=s.flight, pad=f.target||nearestPad(s), route=course(s,pad);
    scale.setAttribute("transform","rotate("+(-f.bank*34)+" 160 108)");
    const heading=Math.round(s.yaw*180/Math.PI);
    data.textContent=[digits(f.speed),digits((heading%360+360)%360),digits(s.y)].join("    ");
    const delta=route.bearing-s.yaw, turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    bearing.textContent=(turn<-.1?"‹  ":"")+pad.house.name.toUpperCase()+"  "+Math.round(route.distance)+" M"+(turn>.1?"  ›":"");
  };
}
