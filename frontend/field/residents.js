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
  const skin = "#c89169";
  const root = new T.Group(),
    limbs = [];
  // Sewn jacket silhouette with a waist, rib cage, sloping shoulders and collar.
  const rings=[[.83,.181,.126],[.91,.215,.148],[1.05,.199,.142],[1.22,.248,.164],[1.32,.254,.141],[1.38,.177,.122],[1.42,.105,.097]];
  const geo=new T.LatheGeometry(rings.map(([y,w])=>new T.Vector2(w,y)),22);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){const row=rings[i%rings.length];pos.setZ(i,pos.getZ(i)*row[2]/row[1])}
  geo.computeVertexNormals();root.add(new T.Mesh(geo,new T.MeshStandardMaterial({color:0x526f67,roughness:.93})));
  root.add(
    model((p) => {
      p("rod",0,1.445,.018,.087,.12,.086,skin);
      p("oval",0,1.535,.093,.104,.066,.077,skin);
      p("oval",0,1.575,.169,.052,.009,.009,"#996950");
      for(const side of [-1,1]){
        p("oval",side*.17,1.26,.118,.028,.154,.017,"#78583d",0,0,-side*.14);
        p("box",side*.17,1.19,.142,.056,.041,.015,"#c5ad81");
        p("oval",side*.065,1.665,.162,.035,.018,.009,"#eee0cd");
        p("oval",side*.065,1.666,.172,.014,.015,.007,"#40372e");
        p("oval",side*.18,1.15,-.177,.029,.218,.032,"#775943",-.22,0,side*.13);
      }
      p("oval", 0, 0.85, 0, 0.239, 0.15, 0.172, "#414c5a");
      p("oval", 0, 1.42, 0, 0.183, 0.08, 0.154, "#b76844");
      p("oval", 0.125, 1.33, -0.12, 0.068, 0.19, 0.035, "#cc8056", 0, 0, 0.33);
      p("oval", 0, 1.65, 0.013, 0.165, 0.201, 0.156, skin);
      p("oval", 0, 1.64, 0.175, 0.049, 0.063, 0.06, skin);
      for (const k of [-1, 1]) {
        p("oval", k * 0.177, 1.65, 0, 0.041, 0.066, 0.035, skin);
        p("oval", k * 0.073, 1.69, 0.155, 0.022, 0.016, 0.013, "#413127");
        p("oval", k * 0.081, 1.72, 0.147, 0.042, 0.012, 0.012, "#554131");
      }
      for (let j = 0; j < 14; j++) {
        const a = (j / 14) * 6.28;
        p(
          "oval",
          0.15 * Math.sin(a),
          1.76 + 0.055 * Math.cos(a),
          0.128 * Math.cos(a),
          0.065,
          0.085,
          0.052,
          "#503f34",
          0.15,
          a,
        );
      }
      p("oval", 0, 1.84, -0.006, 0.239, 0.027, 0.217, "#c39d68", -0.09);
      p("oval", 0, 1.905, -0.008, 0.178, 0.084, 0.151, "#bd9969");
      p("oval", 0, 1.868, 0, 0.179, 0.021, 0.155, "#775e47");
      p("oval", 0, 1.12, -0.183, 0.19, 0.235, 0.104, "#ac774b");
      p("oval", 0, 1.24, -0.25, 0.174, 0.094, 0.058, "#c59867");
      p("oval", 0, 0.99, -0.267, 0.114, 0.071, 0.039, "#99704f");
      for (const side of [-1, 1]) {
        p("oval", side * 0.138, 1.12, -0.25, 0.018, 0.17, 0.025, "#755438");
        p("box", side * 0.138, 1.14, -0.279, 0.042, 0.035, 0.014, "#dab276");
      }
    }),
  );
  for (const side of [-1, 1])
    for (const arm of [false, true]) {
      const pivot = new T.Group();
      pivot.position.set(side * (arm ? 0.245 : 0.118), arm ? 1.33 : 0.84, 0);
      pivot.add(
        model((p) => {
          p(
            "oval",
            side * 0.015,
            arm ? -0.122 : -0.175,
            0,
            arm ? 0.087 : 0.104,
            arm ? 0.18 : 0.218,
            arm ? 0.108 : 0.128,
            arm ? "#557468" : "#57606c",
          );
        }),
      );
      const joint = new T.Group(),
        hinge = arm ? 0.245 : 0.345;
      joint.position.y = -hinge;
      joint.add(
        model((p) => {
          p(
            "oval",
            side * 0.027,
            hinge + (arm ? -0.32 : -0.485),
            0.023,
            arm ? 0.067 : 0.084,
            arm ? 0.146 : 0.193,
            arm ? 0.073 : 0.091,
            arm ? skin : "#515968",
          );
          p(
            "oval",
            side * 0.028,
            hinge + (arm ? -0.447 : -0.73),
            0.064,
            arm ? 0.064 : 0.104,
            arm ? 0.081 : 0.091,
            arm ? 0.068 : 0.156,
            arm ? skin : "#614c3d",
          );
        }),
      );
      if(!arm)joint.add(model(p=>{
        p("oval",side*.028,-.445,.065,.101,.026,.154,"#453e36");
        for(let j=0;j<3;j++)p("box",side*.028,-.345,.095+j*.024,.092,.012,.01,"#b0946e")
      }));
      pivot.add(joint);
      root.add(pivot);
      limbs.push({ pivot, joint, arm, side, sign: side * (arm ? -1 : 1) });
    }
  return { root, limbs };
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
