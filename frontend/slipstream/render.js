import { drawJet } from "./aircraft.js";
import { offset, clamp, SIZE } from "./flight.js";
import { indexAt } from "./terrain.js";

function cloudBank(){
  // The cloud silhouettes are tiled type. Bake the glyphs once and pan the
  // strip with heading, so a stationary aircraft also has a stationary sky.
  const c=document.createElement("canvas");
  c.width=1000;c.height=120;
  const g=c.getContext("2d");
  g.font="4px monospace";
  for(let z=0;z<116;z+=3)for(let x=0;x<1000;x+=3){
    const a=x*Math.PI/500;
    const v=Math.sin(a*3+.7*Math.sin(z/15))+Math.cos(a*7+z*.048)+.5*Math.sin(a*14-z*.18)+.2*Math.sin(a*41+z*.31);
    const h=2.4+Math.pow((z-70)/33,2)-1.05;
    if(v<h)continue;
    const tone=clamp((v-h)*.9,0,1);
    g.fillStyle=tone>.52?"#fff1d5":"#ecded1";g.globalAlpha=.48+tone*.5;
    g.fillRect(x,z,3,3);
    g.fillStyle=tone>.52?"#fff9e6":"#b0b9bb";g.fillText(".:o*#"[Math.floor(tone*4)],x,z+3);
  }
  return c;
}
export function renderer(canvas,terrain){
  const g=canvas.getContext("2d",{alpha:false}), cloud=cloudBank();
  const layer=document.createElement("canvas"),ctx=layer.getContext("2d");
  let w,h,frame,pixels,horizonClip,sky;
  function resize(){
    const rect=canvas.getBoundingClientRect(),factor=Math.max(1.5,Math.sqrt(rect.width*rect.height/165000));
    w=canvas.width=layer.width=Math.max(1,Math.round(rect.width/factor));
    h=canvas.height=layer.height=Math.max(1,Math.round(rect.height/factor));
    frame=ctx.createImageData(w,h);pixels=new Uint32Array(frame.data.buffer);
    horizonClip=new Int32Array(w);
    sky=g.createLinearGradient(0,0,0,h*.5);
    sky.addColorStop(0,"#8eb7c5");sky.addColorStop(.6,"#dbd4c5");sky.addColorStop(1,"#f7dbad");
  }
  function overhead(s) {
    const scale=h/(s.y*3.5+160);
    g.save();g.translate(w/2,h*.55);g.scale(scale,-scale);g.rotate(s.yaw);g.translate(-s.x,-s.z);
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)g.drawImage(terrain.map,i*SIZE,j*SIZE);
    g.restore();
    return p=>{const dx=offset(p.x-s.x),dz=offset(p.z-s.z);
      return [w/2+(dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))*scale,h*.55-(dx*Math.sin(s.yaw)+dz*Math.cos(s.yaw))*scale]};
  }
  function perspective(s,cockpit){
    const sn=Math.sin(s.yaw),cs=Math.cos(s.yaw);
    const focal=Math.max(w*.62,h*.8),eye=s.y+(cockpit?0:12);
    const back=cockpit?0:22, cx=s.x-sn*back,cz=s.z-cs*back;
    const horizon=h*(cockpit?.48:.35)+focal*s.pitch*.62;
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    const sun=w*(.74-Math.sin(s.yaw)*.77);
    g.fillStyle="#fff4cf";g.beginPath();g.arc(sun,horizon-h*.15,h*.042,0,2*Math.PI);g.fill();
    const drift=(s.yaw*165+s.time*.65)%1000;
    for(let x=-drift-1000;x<w;x+=1000)g.drawImage(cloud,x,horizon-115);
    pixels.fill(0);horizonClip.fill(h);
    // March depth slices from near to far. Only fill the newly visible part
    // of each column. Terrain behind a nearer ridge never gets painted.
    for(let d=8;d<670;d+=.85+d*.013){
      const perPixel=d/focal,proj=focal/d;
      const dx=cs*perPixel,dz=-sn*perPixel;
      let x=cx+sn*d-dx*w/2,z=cz+cs*d-dz*w/2;
      const haze=Math.min(235,Math.floor((d/670)**1.3*244)),clear=256-haze;
      for(let col=0;col<w;col++,x+=dx,z+=dz){
        const i=indexAt(x,z),y=Math.max(0,Math.floor(horizon+(eye-terrain.relief[i])*proj));
        const bottom=horizonClip[col]; if(y>=bottom)continue;
        const c=terrain.ink[i];
        const r=((c&255)*clear+201*haze)>>8,green=(((c>>8)&255)*clear+203*haze)>>8,b=(((c>>16)&255)*clear+187*haze)>>8;
        const ink=(0xff000000|b<<16|green<<8|r)>>>0;
        for(let row=y;row<bottom;row++)pixels[row*w+col]=ink;
        horizonClip[col]=y;
      }
    }
    ctx.putImageData(frame,0,0);g.drawImage(layer,0,0);
    return p=>{
      const dx=offset(p.x-cx),dz=offset(p.z-cz),d=dx*sn+dz*cs;
      if(d<8)return null;
      const x=w/2+(dx*cs-dz*sn)*focal/d;
      const y=horizon+(eye-terrain.elevation(p.x,p.z)-3)*focal/d;
      return [x,y];
    };
  }
  function draw(s,mode,station){
    g.imageSmoothingEnabled=false;
    const project=mode==="overhead"?overhead(s):perspective(s,mode==="cockpit");
    const p=project(station);
    if(mode!=="cockpit"){
      const scale=Math.min(w*.043,h*.048);
      drawJet(g,w/2,h*(mode==="overhead"?.55:.62),scale,mode==="overhead"?1.53:.55+s.pitch*.3,s.bank+s.spin,s.time,(s.speed-13)/30);
    }else{
      // The combiner markings sit inside a fixed canopy. The attitude ladder
      // rotates against them as the airframe banks or rolls.
      g.save();g.translate(w*.5,h*.5);g.rotate(-s.bank-s.spin);
      g.strokeStyle="#f8f3c8";g.lineWidth=1;
      for(let i=-2;i<=2;i++){
        const y=i*9+s.pitch*22,n=i===0?20:11;
        g.beginPath();g.moveTo(-n,y);g.lineTo(-4,y);g.moveTo(4,y);g.lineTo(n,y);g.stroke();
      }g.restore();
      g.strokeStyle="#35545a";g.lineWidth=4;g.beginPath();g.moveTo(0,h*.9);g.quadraticCurveTo(w*.5,-h*.73,w,h*.9);g.stroke();
      g.fillStyle="#253b41";g.beginPath();g.moveTo(0,h);g.lineTo(w*.17,h*.91);g.lineTo(w*.32,h*.87);g.lineTo(w*.68,h*.87);g.lineTo(w*.83,h*.91);g.lineTo(w,h);g.fill();
    }
    return p&&{x:p[0]/w,y:p[1]/h};
  }
  return {resize,draw};
}
