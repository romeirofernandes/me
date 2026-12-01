// Model space is starboard, up, nose. Build both halves from the same panels
// so the wing markings roll with the metal and disappear on the underside.
const panels = [];
const face = (color, ...points) => panels.push({color,points});
const ivory="#eee9d6", shadow="#899599", edge="#445761", red="#bd513a", amber="#ed9659";
for(const side of [-1,1]){
  function panel(color,...points) { face(color,...points.map(([x,y,z])=>[side*x,y,z])); }
  panel(shadow,[.6,0,2.4],[5.4,-.35,-1.9],[5.25,-.4,-2.7],[.7,0,-1.5]);
  panel(ivory,[.7,.1,2.5],[5.35,-.25,-1.9],[5.15,-.25,-2.45],[.7,.1,-1.25]);
  panel(red,[3.7,-.11,-.4],[4.45,-.17,-1.07],[4.35,-.17,-2.22],[3.62,-.11,-2.05]);
  panel(edge,[1.2,.13,-1.28],[4.9,-.22,-2.32],[4.9,-.22,-2.18],[1.2,.13,-1.12]);
  panel(ivory,[.56,.2,-1.6],[2.55,.08,-3.65],[2.35,.08,-4.1],[.6,.2,-3.6]);
  panel(red,[1.95,.12,-3.05],[2.55,.1,-3.65],[2.35,.1,-4.1],[1.9,.12,-4]);
  panel(edge,[.32,.04,2],[1.02,-.04,.8],[.93,-.36,-3.08],[.38,-.36,-3.3]);
  panel("#a6adb0",[.48,.42,1.5],[1,.23,.65],[.9,.2,-2.85],[.48,.46,-2.9]);
  panel("#e8e2ca",[.47,.44,1.7],[.92,.26,.63],[.78,.28,-2.35],[.48,.49,-2.4]);
  panel(red,[.5,.39,-1.45],[.64,.43,-3.46],[1.04,1.88,-3.65],[1.02,1.96,-3.19]);
  panel(amber,[1.02,1.96,-3.19],[1.04,1.88,-3.65],[.98,1.63,-3.63],[.96,1.7,-2.92]);
}
const sections=[[5.5,.02,.09],[3.6,.34,.34],[1.3,.60,.61],[-.8,.7,.61],[-3.25,.44,.38]];
for(let i=1;i<sections.length;i++){
  const [z,w,h]=sections[i], [pz,pw,ph]=sections[i-1];
  for(let j=0;j<8;j++){
    const p=(a,b,d,k)=>[a*Math.cos(k*Math.PI/4),b*Math.sin(k*Math.PI/4),d];
    face(["#d1d1c6","#f7f2d9","#f4e8cf","#c5c6bf",shadow,edge,edge,shadow][j],
      p(w,h,z,j),p(w,h,z,j+1),p(pw,ph,pz,j+1),p(pw,ph,pz,j));
  }
}
for(const side of [-1,1]){
  const x=.42*side;
  face(side>0?"#5e8b94":"#345862",[0,.33,3.45],[x,.44,2.45],[x,.55,.68],[0,.72,.35],[0,.99,1.7]);
  face("#bad1c5",[0,.99,1.7],[x*.8,.64,2.55],[0,.42,3.42]);
}

export function drawJet(g,x,y,scale,angle,bank,time,thrust){
  const cb=Math.cos(bank),sb=Math.sin(bank),ca=Math.cos(angle),sa=Math.sin(angle);
  const project=([u,v,z])=>{
    const a=u*cb+v*sb,b=v*cb-u*sb;
    return [x+a*scale,y-(b*ca+z*sa)*scale,b*sa-z*ca];
  };
  function poly(points,color,outline=false){
    g.beginPath();for(const [i,p] of points.entries()) i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]);
    g.closePath();g.fillStyle=color;g.fill();
    if(outline){g.strokeStyle="#45536066";g.lineWidth=.46;g.stroke()}
  }
  for(const side of [-1,1]){
    const p=project([side*.66,.02,-3.1]);
    const flame=1+thrust*1.7+.14*Math.sin(time*27);
    for(const [w,len,c] of [[.26,1.9,"#eb6a38"],[.18,1.35,"#ffbb68"],[.10,.9,"#fff8c6"]]){
      poly([[p[0]-w*scale,p[1]],[p[0],p[1]+len*flame*scale],[p[0]+w*scale,p[1]]],c);
    }
  }
  const faces=panels.map(f=>{
    const pts=f.points.map(project);
    return {color:f.color,pts,d:pts.reduce((t,p)=>t+p[2],0)/pts.length};
  }).sort((a,b)=>a.d-b.d);
  for(const f of faces)poly(f.pts,f.color,true);
  // Stencil the registration and rivets onto the wing plane.
  if(cb*sa>0.14){
    const a=project([-3.55,-.08,-1.8]),b=project([-2.55,-.05,-1.8]),c=project([-3.55,-.08,-2.8]);
    g.save();g.transform(b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]);
    g.fillStyle=edge;g.font="bold .54px monospace";g.fillText("RF–02",0,0);g.restore();
    for(const side of [-1,1])for(let i=0;i<7;i++){
      const p=project([side*(1.25+i*.33),.09-i*.024,.95-i*.31]);
      g.fillStyle="#727e7b";g.fillRect(p[0],p[1],1,1);
    }
  }
}
