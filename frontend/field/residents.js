import * as T from "three";
import { model } from "./landscape.js";
export function balloon() {
  const group = new T.Group(),
    verts = [],
    colors = [];
  const profile = [
    [2.6, 0.44],
    [3.25, 0.82],
    [4.4, 1.88],
    [6, 3.05],
    [7.7, 3.62],
    [9.25, 3.44],
    [10.55, 2.65],
    [11.3, 1.45],
    [11.55, 0.12],
  ];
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
        verts.push(...v);
        colors.push(color.r, color.g, color.b);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  group.add(
    new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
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
export function traveler() {
 const skin="#c89169";
  const root = new T.Group(),
    limbs = [];
  root.add(model(p=>{
 p("oval",0,1.11,0,.275,.36,.185,"#4e7d7b");p("oval",0,.85,0,.239,.15,.172,"#414c5a");
 p("oval",0,1.42,0,.183,.08,.154,"#b76844");p("oval",.125,1.33,-.12,.068,.19,.035,"#cc8056",0,0,.33);
 p("oval",0,1.65,.013,.181,.237,.165,skin);p("oval",0,1.64,.175,.049,.063,.06,skin);
 for(const k of [-1,1]){p("oval",k*.177,1.65,0,.041,.066,.035,skin);p("oval",k*.073,1.69,.155,.022,.016,.013,"#413127");p("oval",k*.081,1.72,.147,.042,.012,.012,"#554131")}
 for(let j=0;j<14;j++){const a=j/14*6.28;p("oval",.15*Math.sin(a),1.76+.055*Math.cos(a),.128*Math.cos(a),.065,.085,.052,"#503f34",.15,a)}
 p("oval",0,1.84,-.006,.295,.042,.251,"#c39d68",-.09);p("oval",0,1.905,-.008,.201,.12,.174,"#bd9969");p("oval",0,1.868,0,.203,.031,.18,"#775e47");
 p("oval",0,1.12,-.183,.19,.235,.104,"#ac774b");p("oval",0,1.24,-.25,.174,.094,.058,"#c59867");
 p("oval",0,.99,-.267,.114,.071,.039,"#99704f");for(const side of [-1,1]){p("oval",side*.138,1.12,-.25,.018,.17,.025,"#755438");p("box",side*.138,1.14,-.279,.042,.035,.014,"#dab276")}
 }));
 for(const side of [-1,1])for(const arm of [false,true]){
 const pivot=new T.Group();pivot.position.set(side*(arm?.245:.118),arm?1.33:.84,0);
 pivot.add(model(p=>{
 p("oval",side*.015,arm?-.122:-.175,0,arm?.1:.112,arm?.18:.218,arm?.108:.128,arm?"#5f8985":"#57606c");
 p("oval",side*.027,arm?-.32:-.485,.023,arm?.067:.084,arm?.146:.193,arm?.073:.091,arm?skin:"#515968");
 p("oval",side*.028,arm?-.447:-.73,.064,arm?.064:.104,arm?.081:.091,arm?.068:.156,arm?skin:"#614c3d")
 }));root.add(pivot);limbs.push({pivot,arm,side,sign:side*(arm?-1:1)})
 }
  return { root, limbs };
}
export function wildlife() {
  const fish = model((p) => {
    p("oval", 0, 0, 0, 0.11, 0.12, 0.32, "#e9e1c7");
    p("oval", 0, 0.055, 0.07, 0.1, 0.085, 0.12, "#c66e3d");
    for(const side of [-1,1]){
 p("oval",side*.045,side*.065,-.32,.033,.11,.13,"#e8c6a2",side*.65);
 p("oval",side*.112,-.025,.09,.083,.019,.079,"#e8c6a2",0,side*.5);
 p("oval",side*.073,.038,.223,.018,.021,.02,"#333638")}
 p("oval",-.036,.091,-.126,.053,.032,.092,"#a85238");
 p("oval",0,.123,-.052,.017,.058,.105,"#e6d2b7");
  });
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
