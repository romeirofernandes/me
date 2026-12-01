import * as T from "three";

export function firewood(){
  let seed=2401;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function texture(paint){
    const c=document.createElement("canvas");c.width=512;c.height=256;
    const g=c.getContext("2d");paint(g);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
  }
  const bark=texture(g=>{
    g.fillStyle="#775d49";g.fillRect(0,0,512,256);
    for(let i=0;i<1400;i++){
      const x=rand()*512,y=rand()*320-50,len=3+rand()**2*83,w=.45+rand()**2*6;
      g.strokeStyle=["#4c4036","#927b60","#584537","#b29b78","#67513d"][i%5];
      g.lineWidth=w;g.beginPath();g.moveTo(x,y);
      g.bezierCurveTo(x+3,y+len*.29,x-3,y+len*.68,x+rand()*6-3,y+len);g.stroke();
    }
  });
  const end=texture(g=>{
    g.scale(1,.5);g.fillStyle="#c19c70";g.fillRect(0,0,512,512);
    for(let j=0;j<34;j++){
      const r=3+j*8;
      g.beginPath();
      for(let k=0;k<=96;k++){
        const a=k*Math.PI/48,rad=r*(1+.031*Math.sin(3*a+j*.12)+.018*Math.cos(7*a));
        const x=251+rad*Math.cos(a), y=263+rad*Math.sin(a);
        if(k===0)g.moveTo(x,y);else g.lineTo(x,y);
      }
      g.strokeStyle=j%4?"#a78056":"#926f4c";g.lineWidth=1+j%3*.6;g.stroke();
    }
    for(let i=0;i<6;i++){
      const a=rand()*Math.PI*2;
      g.lineWidth=3;g.strokeStyle="#6c533e";g.beginPath();
      for(let j=0;j<4;j++){const r=261-j*26, t=a+rand()*.023;
        g.lineTo(251+r*Math.cos(t),263+r*Math.sin(t))}
      g.stroke();
    }
  });
  const wood=(map,color)=>new T.MeshStandardMaterial({map,color,roughness:.97});
  const barkMat=wood(bark,0xffffff),cut=wood(end,0xffffff);
  const char=wood(bark,0x6e5243),scorch=wood(end,0x886247);
  const shape=new T.CylinderGeometry(1,.96,1,24,5),pos=shape.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i),a=Math.atan2(z,x);
    const r=1+.027*Math.cos(7*a)+.035*Math.sin(3*a+y*2);
    pos.setXYZ(i,x*r+.023*Math.sin(y*5),y,z*r);
  }
  shape.computeVertexNormals();
  return (a,b,r,burnt=false)=>{
    const mesh=new T.Mesh(shape,burnt?[char,scorch,scorch]:[barkMat,cut,cut]);
    const axis=new T.Vector3().subVectors(b,a);mesh.scale.set(r,axis.length(),r);
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    mesh.position.copy(a).lerp(b,.5);
    return mesh;
  };
}
