import * as T from "three";
import {envelopeProfile} from "./places.js";

const circle=2*Math.PI;
const paint={
  amber:["#ac3f32","#e98244","#f5c776","#344943"],
  saffron:["#255d60","#509790","#e0c280","#843c33"],
  copper:["#4c4054","#af6043","#ed9956","#353547"],
};
const cloth=new Map();

// One continuous print wraps every four gores. The compass roses sit on
// the equator of the envelope where foreshortening is smallest.
function pattern(id){
  if(cloth.has(id))return cloth.get(id);
  const canvas=document.createElement("canvas");
  canvas.width=768;canvas.height=896;
  const g=canvas.getContext("2d"),[deep,mid,warm,ink]=paint[id],cream="#ffe5af";
  const panel=192;
  for(let i=0;i<4;i++){
    const x=i*panel;
    g.fillStyle=[deep,mid,warm,mid][i];g.fillRect(x,0,panel,896);
    const shade=g.createLinearGradient(x,0,x+panel,0);
    for(const [u,rgba] of [[0,"#37192063"],[.095,"#632f2014"],[.54,"#fff5cc19"],[.89,"#ffdbab0c"],[1,"#48252753"]])
      shade.addColorStop(u,rgba);
    g.fillStyle=shade;g.fillRect(x,0,panel,896);
  }
  for(const [y,invert] of [[155,-1],[571,1]]){
    g.save();g.translate(0,y);g.scale(1,invert);
    for(let i=0;i<4;i++){
      const x=i*panel;
      g.fillStyle=ink;g.fillRect(x,-7,panel,56);
      g.fillStyle=cream;g.fillRect(x,-4,panel,4);g.fillRect(x,41,panel,4);
      for(let j=0;j<6;j++){
        g.fillStyle=j%2?cream:warm;
        g.beginPath();g.moveTo(x+32*j,4);g.lineTo(x+32*(j+1),4);
        g.lineTo(x+32*j+16,37);g.fill();
      }
      g.fillStyle=i%2?warm:cream;
      g.beginPath();g.moveTo(x,49);g.lineTo(x+96,51+(i%2?87:46));g.lineTo(x+192,49);g.fill();
      g.strokeStyle=ink;g.lineWidth=6;
      g.beginPath();g.moveTo(x,49);g.lineTo(x+96,51+(i%2?87:46));g.lineTo(x+192,49);g.stroke();
    }
    g.restore();
  }
  // Woven load tapes across the throat.
  for(const [y,h,c] of [[788,4,cream],[799,7,ink],[811,22,cream],[834,62,ink]]){
    g.fillStyle=c;g.fillRect(0,y,768,h);
  }
  function disk(r,c){
    g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,circle);g.fill();
  }
  g.save();g.translate(384,377);g.scale(1,.765);
  disk(147,ink);disk(138,cream);disk(131,ink);disk(115,warm);disk(109,mid);
  for(let i=0;i<16;i++){
    g.rotate(circle/16);
    const r=i%2?65:i%4?89:112;
    for(const s of [-1,1]){
      g.fillStyle=s===1?cream:ink;
      g.beginPath();g.moveTo(0,0);g.lineTo(0,-r);g.lineTo(s*16,-30);g.fill();
    }
    g.fillStyle=cream;g.fillRect(-2,-128,4,i%4?7:12);
  }
  disk(24,ink);disk(18,cream);disk(10,warm);g.restore();
  for(let i=0;i<=4;i++){
    const x=i*panel;
    g.fillStyle="#3719104d";g.fillRect(x-4,0,8,896);
    g.fillStyle="#fcf0c47c";g.fillRect(x,0,3,896);
    for(let y=1;y<896;y+=10){
      g.fillRect(x-7,y,1.8,5);g.fillRect(x+6,y,1.8,5);
    }
  }
  for(const y of [81,228,519,692,764]){
    g.fillStyle="#37191035";g.fillRect(0,y,768,2.4);
    g.fillStyle="#fff9d88f";
    for(let x=0;x<768;x+=10)g.fillRect(x,y+3,5,1.6);
  }
  g.fillStyle="#ffefd717";
  for(let x=0;x<768;x+=3)g.fillRect(x,0,1,896);
  g.fillStyle="#3c272019";
  for(let y=0;y<896;y+=3)g.fillRect(0,y,768,1);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
  cloth.set(id,map);
  return map;
}

const shapes=new Map();
// Hermite interpolation preserves every cross-section used for contact,
// with extra fabric bulge between the tensioned vertical seams.
export function silkShape(fine){
  if(shapes.has(fine))return shapes.get(fine);
  const rings=[],segments=fine?96:32,rows=fine?4:2;
  for(let j=0;j<envelopeProfile.length-1;j++){
    const [y,r]=envelopeProfile[j], [top,next]=envelopeProfile[j+1];
    const before=envelopeProfile[Math.max(0,j-1)],after=envelopeProfile[Math.min(envelopeProfile.length-1,j+2)];
    const h=top-y,begin=(next-before[1])/(top-before[0])*h,end=(after[1]-r)/(after[0]-y)*h;
    for(let k=0;k<rows;k++){
      const t=k/rows,t2=t*t,t3=t*t2;
      const width=(2*t3-3*t2+1)*r+(t3-2*t2+t)*begin+(-2*t3+3*t2)*next+(t3-t2)*end;
      rings.push([y+t*h,width]);
    }
  }
  rings.push(envelopeProfile.at(-1),[11.55,.001]);
  const points=[],indices=[],uv=[];
  for(let j=0;j<rings.length;j++){
    const [y,r]=rings[j];
    for(let k=0;k<=segments;k++){
      const u=k/segments,a=u*circle;
      const rib=r*(1+.038*Math.abs(Math.sin(8*a))**.87);
      points.push(Math.cos(a)*rib,y+1.05,Math.sin(a)*rib);
      uv.push(4*u,(y-2.6)/8.95);
      if(!j||!k)continue;
      const i=points.length/3-1,l=i-segments-1;
      indices.push(l-1,i-1,l,l,i-1,i);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const normals=g.attributes.normal;
  for(let i=0;i<normals.count;i+=segments+1){
    const n=new T.Vector3().fromBufferAttribute(normals,i)
      .add(new T.Vector3().fromBufferAttribute(normals,i+segments)).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);normals.setXYZ(i+segments,n.x,n.y,n.z);
  }
  shapes.set(fine,g);return g;
}

export function envelope(id){
  const heat={value:0};
  const material=new T.MeshLambertMaterial({map:pattern(id),side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.burn=heat;
    shader.vertexShader="varying float throat;\n"+shader.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\nthroat=1.-smoothstep(3.65,10.6,position.y);");
    shader.fragmentShader="uniform float burn; varying float throat;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",`
        outgoingLight+=burn*throat*throat*(vec3(.378,.077,.025)+diffuseColor.rgb*vec3(2.1,.74,.11));
        #include <opaque_fragment>`);
  };
  const mesh=new T.Mesh(silkShape(true),material);
  return {mesh,heat};
}
