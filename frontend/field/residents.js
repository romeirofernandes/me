import {envelopeProfile} from "./places.js";
import * as T from "three";
import { model } from "./landscape.js";
export function balloon() {
  const group = new T.Group(),
    verts = [],
    colors = [], uvs=[];
  const profile=[];
  // Hermite interpolation keeps the cloth taut through the meridians. The
  // original section rings stay fixed, including the lower load-tape anchors.
  for(let j=0;j<envelopeProfile.length-1;j++){
    const [y,r]=envelopeProfile[j], [top,next]=envelopeProfile[j+1];
    const before=envelopeProfile[Math.max(0,j-1)];
    const after=envelopeProfile[Math.min(envelopeProfile.length-1,j+2)];
    const rise=top-y;
    const startSlope=(next-before[1])/(top-before[0])*rise;
    const endSlope=(after[1]-r)/(after[0]-y)*rise;
    for(let k=0;k<4;k++){
      const t=k/4, t2=t*t, t3=t*t2;
      const width=(2*t3-3*t2+1)*r+(t3-2*t2+t)*startSlope+
        (-2*t3+3*t2)*next+(t3-t2)*endSlope;
      profile.push([y+t*rise,width]);
    }
  }
  profile.push(envelopeProfile.at(-1));
  for (let k = 0; k < 64; k++)
    for (let j = 0; j < profile.length - 1; j++) {
      function point(i, row) {
        const [y, r] = profile[row],
          a = (i * Math.PI) / 32,
          rib = r * (1 + 0.038 * Math.sin((i * Math.PI) / 4) ** 2);
        return [rib * Math.cos(a), y + 1.05, rib * Math.sin(a)];
      }
      const shade =
        Math.floor(k / 4) % 3 === 0
          ? "#f3ca83"
          : Math.floor(k / 4) % 3 === 1
            ? "#d86f47"
            : "#b84537";
      const color = new T.Color(
        j === 4 || j === 24 ? "#e9ac6c" : shade,
      ).multiplyScalar(k % 4 === 0 ? 0.86 : 1);
      for (const v of [
        point(k, j),
        point(k, j + 1),
        point(k + 1, j),
        point(k + 1, j),
        point(k, j + 1),
        point(k + 1, j + 1),
      ]) {
        const a=Math.atan2(v[2],v[0]);
        const u=(a<-.00001?a+Math.PI*2:a)/(Math.PI*2);
        uvs.push(k===63 && u<.1?1:u,(v[1]-3.65)/9.0);
        verts.push(...v);
        colors.push(color.r, color.g, color.b);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
  const fabric=document.createElement("canvas");fabric.width=1024;fabric.height=512;
  const ctx=fabric.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,1024,512);
  // Narrow double seams down each gore, with alternating warp and weft.
  for (let x = 0; x < fabric.width; x += 3) {
    ctx.fillStyle = x % 2 ? "#f3e9db" : "#f8efe6";
    ctx.fillRect(x, 0, 1, fabric.height);
  }
  ctx.fillStyle = "#eddfcf";
  for (let y = 0; y < fabric.height; y += 4) ctx.fillRect(0, y, fabric.width, 1);
  for (let x = 0; x < fabric.width; x += 64) {
    ctx.fillStyle = "#c8b49e";
    ctx.fillRect(x, 0, 3, fabric.height);
    ctx.fillStyle = "#fff9e7";
    for (let y = 0; y < fabric.height; y += 8) ctx.fillRect(x+4,y,1,4);
  }
  const weave=new T.CanvasTexture(fabric);weave.colorSpace=T.SRGBColorSpace;
  geo.computeVertexNormals();
  group.add(
    new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, map:weave, side: T.DoubleSide }),
    ),
  );
  group.add(
    model((p) => {
      for (const side of [-1, 1]) {
        p("box", side * 0.7, 0.53, 0, 0.09, 0.95, 1.35, "#8c5b38");
        p("box", 0, 0.53, side * 0.65, 1.42, 0.95, 0.09, "#b57d4c");
        for (const sign of [-1, 1]) {
          const [height, radius] = envelopeProfile[1];
          const foot = new T.Vector3(side * .66, .88, sign * .64);
          const top = new T.Vector3(side * radius / Math.SQRT2, height + 1.05, sign * radius / Math.SQRT2);
          const axis = top.clone().sub(foot);
          const middle = foot.clone().lerp(top, .5);
          const angle = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0,1,0), axis.clone().normalize()));
          p("rod",middle.x,middle.y,middle.z,.031,axis.length(),.031,"#564332",angle.x,angle.y,angle.z);
          p("oval",top.x,top.y,top.z,.065,.10,.065,"#a27649");
          p("oval",foot.x,foot.y,foot.z,.075,.09,.075,"#bf995d");
        }
        p("box",side*.70,1.01,0,.115,.09,1.49,"#c39b69");
        p("box",0,1.01,side*.67,1.48,.09,.115,"#c39b69");
        for (let n=0;n<14;n++) {
          const z=(n-6.5)*.094;
          p("rod",side*.754,.54,z,.018,.88,.018,"#b88655");
        }
        for (let n = 0; n < 5; n++)
          p(
            "box",
            0,
            0.18 + n * 0.18,
            side * 0.71,
            1.48,
            0.035,
            0.045,
            "#d0a571",
          );
      }
      p("box", 0, 0.08, 0, 1.4, 0.15, 1.35, "#9b724d");
      for(const side of [-1,1]){
        p("rod",side*.635,2.42,0,.028,1.28,.028,"#615b4f",Math.PI/2);
        p("rod",0,2.42,side*.20,.029,1.28,.029,"#615b4f",0,0,Math.PI/2);
      }
      p("rod", 0, 2.55, 0, 0.24, 0.3, 0.24, "#463d3d");
    }),
  );
  return group;
}
export function wildlife() {
  const fish = model((p) => {
    p("oval", 0, 0, 0, 0.11, 0.12, 0.32, "#e9e1c7");
    p("oval", 0, 0.055, 0.07, 0.1, 0.085, 0.12, "#c66e3d");
    for (const side of [-1, 1]) {
      p(
        "oval",
        side * 0.112,
        -0.025,
        0.09,
        0.083,
        0.019,
        0.079,
        "#e8c6a2",
        0,
        side * 0.5,
      );
      p("oval", side * 0.073, 0.038, 0.223, 0.018, 0.021, 0.02, "#333638");
    }
    p("oval", -0.036, 0.091, -0.126, 0.053, 0.032, 0.092, "#a85238");
    p("oval", 0, 0.123, -0.052, 0.017, 0.058, 0.105, "#e6d2b7");
  });
  const tail = model((p) => {
    for (const side of [-1, 1])
      p(
        "oval",
        side * 0.026,
        side * 0.056,
        -0.063,
        0.025,
        0.09,
        0.125,
        "#e6c69e",
        side * 0.55,
      );
  });
  tail.position.z = -0.237;
  fish.add(tail);
  const jelly = model((p) => {
    // Four folded gonads show through the bell of a moon jelly.
    for(let lobe=0;lobe<4;lobe++){
      const a=lobe*Math.PI/2;
      for(let k=0;k<8;k++){
        const arc=(k/7*1.55-.78)*Math.PI;
        const along=.128+.079*Math.cos(arc), across=.066*Math.sin(arc);
        p("oval",along*Math.cos(a)-across*Math.sin(a),.413+.014*Math.cos(arc),
          along*Math.sin(a)+across*Math.cos(a),.032,.022,.032,"#efc2de");
      }
    }
    for (let j=0;j<12;j++) {
      const a=j*Math.PI/6, x=Math.cos(a), z=Math.sin(a);
      p("oval",x*.433,.246,z*.433,.056,.028,.056,"#9de7db");
      if(j%2)continue;
      let px=x*.35, py=.23, pz=z*.35;
      for(let segment=1;segment<=4;segment++){
        const t=segment/4, nx=x*(.35-.12*t)+.09*Math.sin(t*5+a),
          ny=.23-.82*t, nz=z*(.35-.12*t)+.06*Math.cos(t*4+a);
        const axis=new T.Vector3(nx-px,ny-py,nz-pz);
        const rotation=new T.Euler().setFromQuaternion(new T.Quaternion()
          .setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize()));
        const width=.028-.014*t;
        p("rod",(px+nx)/2,(py+ny)/2,(pz+nz)/2,width,axis.length(),width,
          segment%2?"#9ae2db":"#b8b8e8",rotation.x,rotation.y,rotation.z);
        px=nx;py=ny;pz=nz;
      }
    }
  });
  const bellProfile=[[.009,.582],[.11,.578],[.24,.551],[.36,.495],[.445,.414],
    [.479,.337],[.468,.272],[.44,.231],[.419,.238],[.428,.277],[.43,.307]];
  const membrane = new T.Mesh(
    new T.LatheGeometry(bellProfile.map(([r,y])=>new T.Vector2(r,y)),48),
    new T.MeshPhongMaterial({color:0xabc8ed,emissive:0x5487a0,emissiveIntensity:.52,
      specular:0xc9f9fa,shininess:65,transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide}));
  jelly.add(membrane);
  const sail = model((p) => {
    p("oval", 0, 0.3, 0, 3, 0.65, 1.15, "#744834");
    p("rod", 0, 2.8, 0, 0.07, 5, 0.07, "#7c644a");
    p("tetra", 0.65, 2.8, 0, 1.5, 2.2, 0.085, "#f5edd5", 0, 0, -0.25);
  });
  return { fish, jelly, sail };
}
