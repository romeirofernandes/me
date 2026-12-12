import * as T from "three";
import { jellyHeight, jellyPulse } from "./reef.js";
import { jellyHalo } from "./reef-model.js";

// One shared indexed mesh for the folded oral arms, radial canals, fine
// tentacles and scalloped translucent bell. Only the pulse and tint vary.
function anatomy(){
  const positions=[],indices=[],tissue=[],uv=[];
  const tau=Math.PI*2;
  function strip(kind,rows,cols,sample){
    const start=positions.length/3;
    for(let row=0;row<=rows;row++){
      for(let col=0;col<=cols;col++){
        const u=row/rows,v=col/cols;
        positions.push(...sample(u,v));
        tissue.push(kind);uv.push(u,v);
        if(!row||!col)continue;
        const i=start+row*(cols+1)+col;
        indices.push(i-cols-2,i-cols-1,i,i-cols-2,i,i-1);
      }
    }
  }
  for(let j=0;j<18;j++){
    const a=tau*j/18;
    const length=.61+.245*(.5+.5*Math.cos(a*7));
    strip(1,14,3,(u,v)=>{
      const turn=a+.12*Math.sin(7*u+a),curl=.04*Math.sin(a+u*6.4);
      const r=.411-.087*u+curl*(.25+u),w=.012-.0085*u;
      return [r*Math.cos(turn)+w*Math.sin(tau*v),.228-length*u,r*Math.sin(turn)+w*Math.cos(tau*v)];
    });
  }
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2;
    strip(2,21,4,(u,v)=>{
      const angle=a+u*2.34+.24*Math.sin(u*9);
      const r=.116+.052*Math.sin(u*8+a);
      const w=(v-.5)*(.15+.069*Math.sin(15*u))*(1-u*.67);
      const frill=.024*Math.cos(42*u+9*v);
      return [r*Math.cos(angle)+w*Math.sin(angle),.32-u*.852+frill,r*Math.sin(angle)-w*Math.cos(angle)];
    });
    strip(3,22,5,(u,v)=>{
      const arc=(u-.5)*5.33;
      const r=.132+(.082+.022*Math.cos(tau*v))*Math.cos(arc);
      const d=(.073+.022*Math.cos(tau*v))*Math.sin(arc);
      return [r*Math.cos(a)+d*Math.sin(a),.432+.018*Math.sin(tau*v)+.016*Math.cos(arc),
        r*Math.sin(a)-d*Math.cos(a)];
    });
  }
  strip(0,14,64,(u,v)=>{
    const a=tau*v,phi=1.82*u;
    const r=.465*Math.sin(phi)*(1+.024*Math.cos(a*16)*u**3);
    const scallop=.019*Math.cos(16*a)*u**6;
    return [Math.cos(a)*r,.301+.293*Math.cos(phi)+scallop,Math.sin(a)*r];
  });
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("tissue",new T.Float32BufferAttribute(tissue,1));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}
const vertexShader=`
  attribute float tissue;
  uniform float age,pulse;
  varying vec3 n,v;
  varying float part;
  varying vec2 coord;
  void main(){
    vec3 q=position;
    float arm=clamp((.29-q.y)*1.1,0.,1.);
    // A contraction travels from the dome into the rim and down each thread.
    float wave=sin(age-3.6*arm);
    q.xz*=1.-.091*wave*(1.-smoothstep(.18,.58,q.y));
    q.y+=.032*pulse*pow(max(q.y,0.)*1.6,2.);
    q.x+=arm*(.117*sin(age*.72+arm*4.+5.*position.z)+.055*sin(age+arm*7.));
    q.z+=arm*.09*cos(age*.57+arm*4.+position.x*4.);
    vec4 eye=modelViewMatrix*vec4(q,1.);
    n=normalMatrix*normal;
    v=-eye.xyz;part=tissue;coord=uv;
    gl_Position=projectionMatrix*eye;
  }`;
const fragmentShader=`
  uniform vec3 tint,vein;
  uniform float age,glow;
  varying vec3 n,v;
  varying float part;
  varying vec2 coord;
  void main(){
    float u=coord.x;
    float rim=pow(max(0.,1.-abs(dot(normalize(n),normalize(v)))),2.);
    float flicker=.84+.16*sin(18.*u-age*2.);
    vec3 c=mix(tint,vein,.27+rim*.33);
    float alpha=.85;
    if(part<.5){
      float a=coord.y*6.2831853;
      float radial=pow(.5+.5*cos(16.*a+.44*sin(u*9.)),24.)*smoothstep(.1,.67,u);
      float fork=pow(.5+.5*cos(32.*a+.42*sin(u*15.)),28.)*smoothstep(.5,.88,u);
      float edge=smoothstep(.886,.988,u);
      float fringe=pow(.5+.5*cos(64.*a),3.)*edge;
      float flash=pow(abs(dot(normalize(n),normalize(vec3(.38,.71,.46)))),27.);
      c=tint*(.78+.24*flicker)+vein*(.36*rim+.25*radial+.28*edge);
      c+=vec3(.64,.93,1.)*(.58*flash+.47*fringe+.44*rim);
      alpha=.17+.48*rim+.24*radial+.17*fork+.29*edge+.19*fringe+.41*flash;
    }else if(part<1.5){
      c=mix(tint,vein,u)+vec3(.21,.36,.44)*flicker;
      alpha=(.53+.21*rim)*(1.-u*.56);
    }else if(part<2.5){
      c=mix(vein,tint,.35+.31*rim)+.23*flicker;
      alpha=.32+.26*abs(coord.y-.5)+.16*flicker;
    }else{
      c=vein+.26*flicker;
    }
    c*=.78+.41*glow;
    alpha*=1.-smoothstep(8.,21.,length(v));
    gl_FragColor=vec4(c,clamp(alpha,0.,.96));
    #include <colorspace_fragment>
  }`;

export function jellyColony(animals){
  const shape=anatomy(),halo=jellyHalo();
  const colors=[[0x64e6ea,0xf2a8ed],[0x739bfb,0x8ef8e2],[0xd699f5,0xffbead],[0x69ebba,0x8eeafa]];
  return animals.map(animal=>{
    const [tint,vein]=colors[animal.phase%colors.length];
    const uniforms={tint:{value:new T.Color(tint)},vein:{value:new T.Color(vein)},age:{value:0},pulse:{value:0},glow:{value:0}};
    const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,
      depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
    const jelly=new T.Mesh(shape,material),aura=new T.Sprite(halo.clone());
    jelly.userData.noShadow=true;
    jelly.renderOrder=5;
    aura.material.color.setHex(tint);
    aura.position.y=.245;aura.scale.setScalar(2.65);aura.renderOrder=4;
    jelly.add(aura);
    jelly.position.set(animal.x,animal.depth,animal.z);
    jelly.userData.update=(time,day)=>{
      const pulse=jellyPulse(animal,time);
      jelly.position.y=jellyHeight(animal,time);
      jelly.scale.y=1+.1*pulse;
      jelly.rotation.set(.11*Math.sin(time*.73+animal.phase),time*.13+animal.phase,.085*Math.cos(time*.62+animal.phase));
      const glow=1-day*(1-T.MathUtils.smoothstep(-jelly.position.y,1,12));
      uniforms.age.value=time*2+animal.phase;
      uniforms.pulse.value=pulse;
      uniforms.glow.value=glow;
      aura.material.opacity=(.19+.39*glow)*(1+.23*pulse);
    };
    return jelly;
  });
}
