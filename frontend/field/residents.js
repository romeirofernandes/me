import {envelopeProfile} from "./places.js";
import * as T from "three";
import { model } from "./landscape.js";
export function balloon() {
  const group = new T.Group(),
    verts = [],
    colors = [], uvs=[];
  const profile=envelopeProfile;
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
        j === 1 || j === 6 ? "#e9ac6c" : shade,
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
  ctx.font="17px monospace";ctx.textAlign="center";
  for(let row=0;row<24;row++)for(let col=0;col<64;col++){
    ctx.fillStyle=row%8===0?"#b89c85":"#e0ccba";
    const glyph=row%8===0?String((col+row)%10):["|","(", ".",")","^"][col%5];
    ctx.fillText(glyph,col*16+8,row*22+14);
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
        for (const z of [-0.63, 0.63])
          p(
            "rod",
            side * 0.62,
            2.35,
            z,
            0.031,
            3.15,
            0.031,
            "#4a453d",
            z * 0.11,
            0,
            -side * 0.085,
          );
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
    p("oval", 0, 0.34, 0, 0.48, 0.28, 0.47, "#afbcf6");
    for (let j = 0; j < 7; j++) {
      const a = j * 0.9;
      p(
        "rod",
        Math.sin(a) * 0.24,
        -0.16,
        Math.cos(a) * 0.23,
        0.027,
        0.83,
        0.024,
        "#97dcd6",
        Math.sin(a) * 0.17,
      );
    }
  });
  const sail = model((p) => {
    p("oval", 0, 0.3, 0, 3, 0.65, 1.15, "#744834");
    p("rod", 0, 2.8, 0, 0.07, 5, 0.07, "#7c644a");
    p("tetra", 0.65, 2.8, 0, 1.5, 2.2, 0.085, "#f5edd5", 0, 0, -0.25);
  });
  return { fish, jelly, sail };
}
