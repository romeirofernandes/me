import * as T from "three";

// A small tile of directional wave slopes, low-pass filtered by the GPU as
// it recedes. The other two channels provide foam density and wind streaks.
// Integer frequencies make the edges match, including every mip level.
export function capillaries(){
  const size=256,count=size*size,values=new Float32Array(count*4);
  const sine=Float32Array.from({length:size},(_,i)=>Math.sin(i*Math.PI*2/size));
  let seed=126;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let band=0;band<5;band++){
    const waves=10+band*2;
    const amplitude=[.30,.42,.36,.23,.15][band]/Math.sqrt(waves);
    for(let j=0;j<waves;j++){
      const k=3.7*2**band*(1+random()*.74);
      const angle=(random()-.5)*(1.42+band*.29);
      const a=Math.round(k*Math.cos(angle)),b=Math.round(k*Math.sin(angle));
      const phase=Math.floor(random()*size),dx=amplitude*a/k,dy=amplitude*b/k;
      for(let y=0,i=0;y<size;y++){
        let t=phase+y*b;
        for(let x=0;x<size;x++,t+=a,i+=4){
          const n=sine[t&255];
          values[i]+=n*dx;
          values[i+1]+=n*dy;
          values[i+2]+=sine[(t+64)&255]*amplitude;
          values[i+3]+=sine[(x*b+y*a+phase)&255]*amplitude;
        }
      }
    }
  }
  const bytes=new Uint8Array(values.length);
  for(let i=0;i<values.length;i++)bytes[i]=Math.min(255,Math.max(0,128+values[i]*88));
  const texture=new T.DataTexture(bytes,size,size,T.RGBAFormat);
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}
