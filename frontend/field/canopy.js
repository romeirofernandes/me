import { course } from "./places.js";
import { nearestPad, padHeight, rollAngle } from "./flight.js";

const ticks=Array.from({length:41},(_,i)=>`
  <path d="M0 -56V${i%5?-51:-46}" transform="rotate(${i*6.5-130})" stroke-width="${i%5?1:2}"/>`).join("");

function gauge(x,id,unit,max){
  return `<g transform="translate(${x} 110)">
    <use href="#bezel"/>
    <g fill="none" stroke="#eee2bd">${ticks}</g>
    <g fill="#f2e3b8" font-size="10">
    ${Array.from({length:5},(_,i)=>{
      const a=(i*65-130)*Math.PI/180;
      return `<text x="${Math.sin(a)*37}" y="${3-Math.cos(a)*37}">${i*max/4}</text>`;
    }).join("")}
    <text y="-15" font-size="9">${unit}</text>
    </g>
    <g id="${id}">
      <path d="M-2 14L.2 -52H2L5 14Z" fill="#020b08" opacity=".83"/>
      <path d="M-3 12L-.8 -54H.8L3 12Z" fill="#ee693a"/>
      <path d="M-.8 -54H.8L1.24 -43H-1.24Z" fill="#ffe4a4"/>
      <circle r="5" fill="url(#brass)" stroke="#704326"/>
    </g>
    <rect x="-20" width="40" y="24" height="20" rx="3" fill="#0f1a19" stroke="#817354"/>
    <text class="reading" id="${id}-value" y="39" fill="#ffe1a1" font-size="15"></text>
    <circle r="60" fill="url(#dial-glass)"/>
  </g>`;
}

// Brass fittings, a padded cowl and mechanical instruments. The panel has
// its own aspect ratio so that round dials stay round on tall phones.
export function mountCanopy(canvas) {
  const frame=document.createElement("div");
  frame.id="canopy";
  frame.hidden=true;
  frame.setAttribute("aria-hidden","true");
  frame.innerHTML=`
    <svg width="100%" height="100%" viewBox="0 0 1400 800" preserveAspectRatio="none">
      <defs>
        <linearGradient id="alloy" x2="0" y2="1">
          <stop stop-color="#b4bcab"/><stop offset=".12" stop-color="#326061"/>
          <stop offset=".38" stop-color="#1e403f"/><stop offset="1" stop-color="#111c1c"/>
        </linearGradient>
        <linearGradient id="visor" x2=".18" y2="1">
          <stop stop-color="#165561" stop-opacity=".27"/><stop offset=".37" stop-color="#215073" stop-opacity="0"/>
          <stop offset="1" stop-color="#18372e" stop-opacity=".38"/>
        </linearGradient>
        <path id="arch" d="M-35 810 Q-7 147 299 26 Q700 -128 1101 26 Q1407 147 1435 810"/>
        <path id="dash" d="M-20 740 Q210 698 465 705H935Q1190 698 1420 740V820H-20Z"/>
      </defs>
      <rect width="1400" height="800" fill="url(#visor)"/>
      <g fill="none">
        <use href="#arch" stroke="#101b1a" stroke-width="54"/>
        <use href="#arch" stroke="#c68c53" stroke-width="48"/>
        <use href="#arch" stroke="#1b2422" stroke-width="44"/>
        <use href="#arch" stroke="url(#alloy)" stroke-width="39"/>
        <use href="#arch" stroke="#132826" stroke-width="27"/>
        <use href="#arch" stroke="url(#alloy)" stroke-width="24"/>
        <use href="#arch" stroke="#14211d" stroke-linecap="round" stroke-width="11" stroke-dasharray=".01 53"/>
        <use href="#arch" stroke="#aa8454" stroke-linecap="round" stroke-width="7" stroke-dasharray=".01 53"/>
        <use href="#arch" stroke="#ffefbf" stroke-linecap="round" stroke-width="3" stroke-dasharray=".01 53" transform="translate(-1 -1)"/>
      </g>
      <use href="#dash" fill="#20312d" stroke="#37231c" stroke-width="27"/>
      <use href="#dash" fill="none" stroke="#6b4531" stroke-width="18"/>
      <use href="#dash" fill="none" stroke="#d3a479" stroke-width="2" stroke-dasharray="6 6"/>
    </svg>
    <svg class="dash" viewBox="0 0 720 220" text-anchor="middle">
      <defs>
        <linearGradient id="brass" x2=".3" y2="1">
          <stop stop-color="#fff1be"/><stop offset=".32" stop-color="#ac6e33"/>
          <stop offset=".75" stop-color="#74411d"/><stop offset="1" stop-color="#d49b54"/>
        </linearGradient>
        <linearGradient id="dial-glass" x1=".35" y1="0" x2=".67" y2="1">
          <stop stop-color="#c9e8ff" stop-opacity=".28"/>
          <stop offset=".46" stop-color="#73959c" stop-opacity=".14"/>
          <stop offset=".47" stop-color="#d4f1ff" stop-opacity=".025"/>
          <stop offset="1" stop-color="#ffeece" stop-opacity=".085"/>
        </linearGradient>
        <linearGradient id="panel" x2="0" y2="1">
          <stop stop-color="#527067"/><stop offset=".26" stop-color="#2a433d"/>
          <stop offset=".95" stop-color="#13221d"/>
        </linearGradient>
        <path id="coaming" d="M-30 246Q48 228 94 108Q119 37 180 29Q360 6 540 29Q601 37 626 108Q672 228 750 246Z"/>
        <g id="bezel">
          <circle r="73" fill="#151c19"/>
          <circle r="69" fill="url(#brass)"/>
          <circle r="66" fill="none" stroke="#503a28" stroke-width=".86"/>
          <circle r="64" fill="none" stroke="#edcd83" stroke-width=".88"/>
          <circle r="61" stroke="#ead393" stroke-width="1.4" fill="#182420"/>
          <circle r="58" fill="none" stroke="#100f0c" stroke-width="2"/>
          <path d="M-65 -2v5M65 -2v5M-2 -65h5M-2 65h5" stroke="#35291c" stroke-width="2"/>
        </g>
        <clipPath id="horizon-window"><circle r="54"/></clipPath>
      </defs>
      <use href="#coaming" fill="url(#panel)" stroke="#281c16" stroke-width="22"/>
      <use href="#coaming" fill="none" stroke="#80523b" stroke-width="15"/>
      <use href="#coaming" fill="none" stroke="#deb08a" stroke-width="1.5" stroke-dasharray="5 5"/>
      ${[118,602,203,517].map((x,i)=>`<g transform="translate(${x} ${i<2?142:196})">
        <circle r="6.5" fill="#13231f"/><circle r="5" fill="url(#brass)"/>
        <path d="M-3 0H3" stroke="#61462e" stroke-width="1.3" transform="rotate(${i*65})"/>
      </g>`).join("")}
      ${gauge(202,"airspeed","M/S",24)}
      ${gauge(518,"height","ALT M",64)}
      <g transform="translate(360 104)">
        <use href="#bezel"/>
        <g clip-path="url(#horizon-window)">
          <g id="bank-scale">
            <rect x="-60" y="-100" width="120" height="100" fill="#518998"/>
            <rect x="-60" width="120" height="100" fill="#a4653e"/>
            <path d="M-60 0H60M-17 -15H17M-17 15H17M-10 -30H10M-10 30H10" fill="none" stroke="#faedd2" stroke-width="2"/>
          </g>
          <path d="M-42 0H-12L0 9 12 0H42" fill="none" stroke="#412f1b" stroke-width="7"/>
          <path d="M-42 0H-12L0 9 12 0H42" fill="none" stroke="#ffcc66" stroke-width="4"/>
        </g>
        <path d="M-6 -55H6L0 -43Z" fill="#ffdc8b"/>
        <rect x="-29" y="30" rx="3" width="58" height="20" fill="#142622" stroke="#b59858"/>
        <text class="reading" id="course" y="45" fill="#ffe1a1" font-size="15"></text>
        <circle r="60" fill="url(#dial-glass)"/>
      </g>
      <rect x="235" y="182" width="250" height="30" rx="5" fill="#13221d" stroke="#c58a48" stroke-width="2"/>
      <text id="pad-bearing" x="360" y="202" fill="#f0d599" font-size="15"/>
    </svg>`;
  canvas.after(frame);
  const at=id=>frame.querySelector("#"+id);
  const speed=at("airspeed"), height=at("height"), horizon=at("bank-scale");
  const heading=at("course"), bearing=at("pad-bearing");
  const speedText=at("airspeed-value"),heightText=at("height-value");
  function label(node,text) {
    if(node.textContent!==text)node.textContent=text;
  }
  let last=-1;
  return (s,t)=>{
    const visible=!!(s.flight && s.first);
    if(frame.hidden===visible)frame.hidden=!visible;
    if(!visible || t-last<1/30)return;
    last=t;
    const f=s.flight, pad=f.target||nearestPad(s), route=course(s,pad);
    horizon.setAttribute("transform",`rotate(${(f.bank+rollAngle(f))*180/Math.PI}) translate(0 ${f.nose*68})`);
    speed.setAttribute("transform",`rotate(${-130+260*f.speed/24})`);
    height.setAttribute("transform",`rotate(${-130+260*s.y/64})`);
    label(speedText,String(Math.round(f.speed)));
    label(heightText,String(Math.round(s.y)));
    label(heading,String((Math.round(s.yaw*180/Math.PI)%360+360)%360).padStart(3,"0")+"°");
    if(f.waiting)return label(bearing,"AWAITING CLEARANCE");
    if(f.final)return label(bearing,s.y-f.final.floor<.3?"TOUCHDOWN":padHeight(s)+" M ABOVE PAD");
    const delta=route.bearing-s.yaw, turn=Math.atan2(Math.sin(delta),Math.cos(delta));
    label(bearing,(turn<-.1?"‹  ":"")+pad.house.name.toUpperCase()+"  "+Math.round(route.distance)+" M"+(turn>.1?"  ›":""));
  };
}
