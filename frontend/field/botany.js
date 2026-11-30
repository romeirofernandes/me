import * as T from "three";

const sprays=["broad","willow","pine","fern"];
// Three bent sprays give the crowns depth from the ground and from the balloon.
export function leafyBough(kind) {
  const positions=[],uv=[],tile=sprays.indexOf(kind);
  for(let j=0;j<3;j++){
    const angle=j*2.39996, dx=Math.cos(angle),dz=Math.sin(angle);
    for(let col=0;col<2;col++)for(let row=0;row<2;row++){
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        const s=(col+u)/2,t=(row+v)/2,bow=.22*Math.sin(Math.PI*s);
        const x=(s-.5)*2, depth=(t-.46)*(j===2?1.86:.59)+bow;
        const y=(t-.38)*(j===2?.38:1.42)+.13*Math.sin(Math.PI*t)-.12*Math.abs(x);
        positions.push(dx*x-dz*depth,y,dz*x+dx*depth);
        uv.push((tile+.004+.992*s)/4,.005+.99*t);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  return g;
}
export function canopyMaterial(){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,alphaTest:.38});
  if(typeof document==="undefined")return material;
  const c=document.createElement("canvas");c.width=1024;c.height=256;
  const g=c.getContext("2d");
  sprays.forEach((kind,i)=>{
    g.save();g.translate(i*256,0);g.beginPath();g.rect(0,0,256,256);g.clip();
    const pine=kind==="pine",fern=kind==="fern",willow=kind==="willow";
    for(let j=0;j<(fern?9:17);j++){
      const a=j*2.39996, r=70+47*(.5+.5*Math.sin(j*4.3)), x=128+r*Math.cos(a),
        y=118+r*Math.sin(a), rootX=128,rootY=fern?219:153, bend=willow?56:17;
      g.strokeStyle=pine?"#847d62":"#9b9e70";g.lineWidth=fern?2.3:1.8;
      g.beginPath();g.moveTo(rootX,rootY);g.quadraticCurveTo((rootX+x)/2,(rootY+y)/2-bend,x,y);g.stroke();
      for(let k=1;k<=10;k++)for(const side of [-1,1]){
        const f=k/10, bx=rootX+(x-rootX)*f,by=rootY+(y-rootY)*f-2*bend*f*(1-f),
          lean=Math.atan2(y-rootY-2*bend*(1-2*f),x-rootX)+side*(fern?.91:.69);
        const len=(pine?14:fern?19:willow?18:12)*(1.18-.51*f);
        const width=pine?2.5:willow?3.4:fern?4.6:7.3;
        const ex=bx+len*Math.cos(lean),ey=by+len*Math.sin(lean)+(willow?10:0);
        const mx=(bx+ex)/2;
        const midY=(by+ey)/2,wx=-Math.sin(lean)*width,wy=Math.cos(lean)*width;
        const shade=168+Math.floor(71*(.5+.5*Math.sin(k*4.1+j*2.4+side)));
        g.fillStyle='rgb('+shade+','+(shade+6)+','+(shade-12)+')';
        g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo(mx+wx,midY+wy,ex,ey);
        g.quadraticCurveTo(mx-wx,midY-wy,bx,by);g.fill();
      }
    }
    g.restore();
  });
  material.map=new T.CanvasTexture(c);material.map.colorSpace=T.SRGBColorSpace;
  material.map.anisotropy=4;return material;
}

const axis=new T.Vector3(), up=new T.Vector3(0,1,0), q=new T.Quaternion(), angles=new T.Euler();
function limb(part,solid,a,b,r,color,hard=false){
  axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  const length=axis.length();
  angles.setFromQuaternion(q.setFromUnitVectors(up,axis.normalize()));
  const g=part("bark",(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,length,r*.91,
    color,angles.x,angles.y,angles.z);
  if(hard)solid(g);
}

const species={
  oak:{bark:"#6e5946",leaves:["#506e44","#678049","#829255"],girth:.087,bough:"canopy"},
  birch:{bark:"#c4b9a0",leaves:["#748747","#889a58","#a3a65a"],girth:.039,bough:"canopy"},
  willow:{bark:"#796f54",leaves:["#617b58","#789366","#95a377"],girth:.064,bough:"willow"},
  pine:{bark:"#775c46",leaves:["#405f50","#507666","#668574"],girth:.057,bough:"pine"},
};

export function growTree(part,solid,x,y,z,h,kind,seed){
  const style=species[kind], phase=seed*2.4, lean=h*(kind==="willow"?.16:.065);
  const foot=[x,y-.15,z], fork=[x+lean*.35,y+h*.52,z+.095*Math.sin(phase)];
  const crown=[x+lean*Math.cos(phase),y+h,z+lean*Math.sin(phase)];
  limb(part,solid,foot,fork,h*style.girth,style.bark,true);
  limb(part,solid,fork,crown,h*style.girth*.72,style.bark,true);
  if(kind==="birch"){
    for(let i=0;i<8;i++){
      const f=.12+i*.097;
      part("oval",foot[0]+(fork[0]-foot[0])*f,foot[1]+(fork[1]-foot[1])*f,
        z-.025,h*style.girth*(1-.37*f),.025,h*style.girth*.89*(1-.37*f),"#695e50",.07,i*.81,.07);
    }
  }
  if(kind==="oak" || kind==="willow"){
    for(let j=0;j<4;j++){
      const a=phase+j*1.57;
      limb(part,solid,[x,y+.31,z],[x+.49*Math.cos(a),y-.07,z+.49*Math.sin(a)],h*.04,style.bark);
    }
  }
  const levels=kind==="pine"?5:kind==="birch"?6:9;
  for(let j=0;j<levels;j++){
    const f=(j+.4)/levels, a=phase+j*2.39996;
    const ring=kind==="pine"?5:1;
    for(let k=0;k<ring;k++){
      const dir=a+k*Math.PI*2/ring, dx=Math.cos(dir), dz=Math.sin(dir);
      const spread=kind==="pine"?.36*(1-f)+.06:kind==="birch"?.16+.075*Math.sin(a):.24+.13*Math.sin(a);
      const branchY=y+h*(.30+.59*f);
      const [lower,upper]=branchY<fork[1] ? [foot,fork] : [fork,crown];
      const along=(branchY-lower[1])/(upper[1]-lower[1]);
      const start=lower.map((v,index)=>v+(upper[index]-v)*along);
      const tip=[start[0]+dx*h*spread,start[1]+h*(kind==="pine"?.025:.16+.09*f),start[2]+dz*h*spread];
      limb(part,solid,start,tip,h*(kind==="pine"?.022:.042)*(1-.48*f),style.bark,kind!=="pine" && j<4);
      const size=h*(kind==="pine"?.29*(1-f)+.06:kind==="birch"?.23:.34);
      for(let l=0;l<(kind==="pine"?1:3);l++){
        const turn=dir+(l-1)*1.15, reach=l===0?0:size*.55;
        part(style.bough,tip[0]+reach*Math.cos(turn),tip[1]+size*(l===0?0:.23),tip[2]+reach*Math.sin(turn),
          size,size*(kind==="willow"?1.64:kind==="pine"?.76:1.05),size*.93,
          style.leaves[(j+k+l)%3],.18*Math.sin(dir),turn,.20*Math.cos(turn));
      }
    }
  }
}

export function understory(part,x,y,z,kind,seed){
  const a=seed*2.4;
  if(kind===0){
    part("fern",x,y+.045,z,.82,.96,.78,"#69834c",0,a);
    part("fern",x+.24,y+.05,z+.18,.52,.66,.57,"#86a259",0,a+1.2);
    return;
  }
  const h=kind===1?.70:.42;
  for(let j=0;j<7;j++){
    const dir=a+j*2.4,reach=.13+.35*(j%3)/2;
    const bx=x+reach*Math.cos(dir),bz=z+reach*Math.sin(dir),by=y+h*(.56+.41*Math.sin(j+1));
    part("canopy",bx,by,bz,.48,.53,.46,["#5c794a","#778943","#8d9b5a"][j%3],.43,dir);
    if(kind===1 && j%2===0){
      for(let k=0;k<4;k++)part("oval",bx+.13*Math.sin(k),by+.1+.065*Math.cos(k),bz-.17+.05*k,
        .036,.039,.035,"#823e49");
    }
  }
}
