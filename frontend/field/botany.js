import * as T from "three";

const sprays=["broad","fern"];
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
        uv.push((tile+.004+.992*s)/sprays.length,.005+.99*t);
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
  const c=document.createElement("canvas");c.width=256*sprays.length;c.height=256;
  const g=c.getContext("2d");
  sprays.forEach((kind,i)=>{
    g.save();g.translate(i*256,0);g.beginPath();g.rect(0,0,256,256);g.clip();
    const fern=kind==="fern";
    for(let j=0;j<(fern?9:17);j++){
      const a=j*2.39996, r=70+47*(.5+.5*Math.sin(j*4.3)), x=128+r*Math.cos(a),
        y=118+r*Math.sin(a), rootX=128,rootY=fern?219:153, bend=17;
      g.strokeStyle="#9b9e70";g.lineWidth=fern?2.3:1.8;
      g.beginPath();g.moveTo(rootX,rootY);g.quadraticCurveTo((rootX+x)/2,(rootY+y)/2-bend,x,y);g.stroke();
      for(let k=1;k<=10;k++)for(const side of [-1,1]){
        const f=k/10, bx=rootX+(x-rootX)*f,by=rootY+(y-rootY)*f-2*bend*f*(1-f),
          lean=Math.atan2(y-rootY-2*bend*(1-2*f),x-rootX)+side*(fern?.91:.69);
        const len=(fern?19:12)*(1.18-.51*f);
        const width=fern?4.6:7.3;
        const ex=bx+len*Math.cos(lean),ey=by+len*Math.sin(lean);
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

// One broadleaf form throughout the island. Stable per-tree proportions keep
// each fork, crown and lean recognizable across visits.
export function growTree(part,solid,x,y,z,h,seed){
  const phase=seed*2.39996, spread=.32+.075*Math.sin(phase+1);
  const bend=.045+.036*Math.cos(seed*1.73);
  const dx=h*bend*Math.cos(phase), dz=h*bend*Math.sin(phase);
  const foot=[x,y-.14,z],fork=[x+dx*.34,y+h*(.43+.05*Math.sin(seed)),z+dz*.34];
  const top=[x+dx,y+h,z+dz];
  const girth=h*(.067+.011*Math.cos(phase));
  limb(part,solid,foot,fork,girth,"#695746",true);
  limb(part,solid,fork,top,girth*.72,"#705d49",true);
  const tones=["#567e59","#71935f","#86a16a","#648a60"];
  const count=7+seed%4;
  for(let j=0;j<count;j++){
    const f=j/(count-1), angle=phase+j*2.39996;
    const width=h*spread*(1-.64*f)*(.9+.16*Math.sin(seed+j*3.3));
    const start=fork.map((v,k)=>v+(top[k]-v)*f*.84);
    const tip=[start[0]+width*Math.cos(angle),start[1]+h*(.23+.05*Math.sin(angle)),start[2]+width*Math.sin(angle)];
    limb(part,solid,start,tip,girth*(.48-.25*f),"#75634e",j<4);
    const size=h*(.22+.055*Math.sin(angle+.8));
    part("foliage",...tip,size*1.17,size*.84,size,tones[(seed+j)%4],.16,angle,.11);
    part("foliage",tip[0]+width*.29*Math.cos(angle+.7),tip[1]+size*.43,
      tip[2]+width*.29*Math.sin(angle+.7),size*.86,size*.69,size*.82,tones[(seed+j+1)%4],.27,-angle,.18);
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
