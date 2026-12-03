// Twelve small shared frames of flying enamel-coloured chips and an impact star.
const frames=[];
export const flashDuration=.34;
export function impactFrame(progress){
  const i=Math.max(0,Math.min(11,Math.floor(progress*12)));
  if(frames[i])return frames[i];
  const c=document.createElement("canvas");c.width=c.height=128;
  const g=c.getContext("2d"),u=i/11;
  g.translate(64,64);
  for(let n=0;n<10;n++){
    const angle=n*2.39996,r=(12+41*u)*(n%3===0?1:.82);
    g.save();g.rotate(angle);g.translate(r,0);
    g.fillStyle=n%3===0?"#ffb44e":"#fff5b5";
    const len=(13-7*u)*(1-u*.85),w=(3.7-u*2)*(1-u*.5);
    g.beginPath();g.moveTo(-len,0);g.lineTo(0,-w);g.lineTo(4,0);g.lineTo(0,w);g.fill();g.restore();
  }
  if(u<.55){
    g.fillStyle="#fff9d7";g.beginPath();
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,r=(j%2?7:24)*(1-u/.55);
      g.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    g.fill();
  }
  return frames[i]=c;
}
