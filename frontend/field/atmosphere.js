import { radius } from "./planet.js";
import * as T from "three";
const noise = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.07)*.28+noise(p*4.1)*.12+noise(p*8.)*.05;}
`;
export function atmosphere() {
  const uniforms = {
    impacts:{value:Array.from({length:8},()=>new T.Vector4(0,0,0,-20))},
    strength:{value:new Float32Array(8)},
    time: { value: 0 }, hullInverse:{value:new T.Matrix4()},
    sun: { value: new T.Vector3() },
    light: { value: 1 },
  };
  const layers=["near","far"].map(name=>{
    const tex=new T.TextureLoader().load("/ascii-sky/clouds-"+name+".webp");
    tex.wrapS=T.RepeatWrapping;
    return tex;
  });
  const glyphs=document.createElement("canvas");glyphs.width=128;glyphs.height=16;
  const ctx=glyphs.getContext("2d");ctx.font="bold 15px monospace";ctx.fillStyle="white";ctx.textAlign="center";
  Array.from(".:+ox*#%").forEach((ch,i)=>ctx.fillText(ch,i*16+8,13));
  const glyphMap=new T.CanvasTexture(glyphs);
  const sky = new T.Mesh(
    new T.SphereGeometry(430, 30, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {...uniforms,sun:{value:new T.Vector3()},orbit:{value:0},nearCloud:{value:layers[0]},farCloud:{value:layers[1]},glyphs:{value:glyphMap}},
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;uniform vec3 sun;uniform float time,light,orbit;
 uniform sampler2D nearCloud,farCloud,glyphs;
 ${noise}
 float starLayer(vec2 uv,float scale,float cutoff){
   vec2 g=uv*scale, cell=floor(g);
   vec2 offset=vec2(hash(cell+17.),hash(cell+85.))*.72+.14;
   float r=length(fract(g)-offset);
   return step(cutoff,hash(cell))*(1.-smoothstep(.012,.16,r));
 }
 vec3 galaxy(vec3 d){
   vec2 uv=vec2(atan(d.x,d.z)/6.283185+.5,asin(d.y)/3.14159+.5);
   float lat=dot(d,normalize(vec3(.32,.73,-.57)));
   vec2 dustUV=vec2(dot(d,vec3(1.,.2,.6)),dot(d,vec3(-.5,.8,.3)))*5.;
   float dust=fbm(dustUV*2.8),band=exp(-pow((lat+.08*(dust-.5))*5.8,2.));
   vec3 bg=vec3(.012,.019,.047)+vec3(.16,.118,.23)*band*(.2+dust)*fbm(dustUV*9.);
   bg+=vec3(.09,.135,.18)*exp(-abs(lat)*12.)*smoothstep(.43,.72,dust);
   vec3 stars=vec3(.79,.84,1.)*starLayer(uv,520.,.90)+vec3(.96,.80,.63)*starLayer(uv,175.,.95);
   return bg+stars;
 }
 void main(){vec3 d=normalize(dir);float h=max(0.,d.y),dusk=1.-smoothstep(.0,.45,abs(sun.y));
 vec3 low=mix(vec3(.21,.23,.36),mix(vec3(.83,.9,.88),vec3(1.,.77,.62),dusk),light);
 vec3 high=mix(vec3(.045,.075,.18),vec3(.29,.59,.78),light);
 vec3 col=mix(low,high,smoothstep(-.025,.78,h));
 vec2 skyUV=d.xz/(.7+h);
 vec2 grid=skyUV*285.,cell=floor(grid);
 float seed=hash(cell),phase=hash(cell+17.);
 float flicker=.77+.15*sin(time*(1.+phase)+seed*72.)+.08*sin(time*2.1+phase*32.);
 vec2 sub=fract(grid)-.5;
 float stars=step(.994,seed)*(1.-smoothstep(.04,.33,length(sub)))*flicker*(1.-light)*smoothstep(.04,.3,h);
 // A short, tapered trail crosses a different patch of sky each cycle.
 float cycle=floor(time/21.),age=mod(time,21.)-3.;
 float a=6.28318*hash(vec2(cycle,3.));
 vec2 radial=vec2(cos(a),sin(a)),axis=normalize(radial*.65+vec2(-radial.y,radial.x));
 vec2 head=radial*(.32+.45*hash(vec2(cycle,7.)))+axis*age*.20;
 vec2 offset=skyUV-head;
 float tail=-dot(offset,axis),width=abs(dot(offset,vec2(-axis.y,axis.x)));
 float trail=(1.-smoothstep(.0006,.003,width))*smoothstep(-.003,.003,tail)*(1.-smoothstep(.0,.12,tail));
 stars+=trail*smoothstep(0.,.12,age)*(1.-smoothstep(.66,.98,age))*(1.-light)*smoothstep(.1,.24,h);
 col+=stars;vec3 orb=sun.y<-.08?-sun:sun;float dist=length(d-orb);
 col+=vec3(.98,.76,.44)*exp(-dist*13.)*.25;col=mix(col,vec3(1.,.94,.79),1.-smoothstep(.032,.037,dist));
 vec2 uv=vec2(atan(d.x,d.z)/6.283185+.5,asin(d.y)/1.5708);
 vec2 cells=vec2(960.,85.), tile=floor(uv*cells);
 vec2 sampleUV=(tile+.5)/cells;
 vec2 nearMask=texture2D(nearCloud,vec2(sampleUV.x*2.+time*.0012,sampleUV.y*1.25)).rg;
 vec2 farMask=texture2D(farCloud,vec2(sampleUV.x*2.-time*.0006,sampleUV.y*1.1)).rg;
 float cloud=max(nearMask.r,farMask.r*.65)*smoothstep(0.,.035,d.y)*(1.-smoothstep(.78,.94,d.y));
 float tone=max(nearMask.g,farMask.g*.7);
 float glyph=floor(clamp(tone*4.+hash(tile)*3.,0.,7.));
 vec2 subcell=fract(uv*cells);
 float ink=texture2D(glyphs,vec2((glyph+subcell.x)/8.,subcell.y)).a;
 vec3 vapor=mix(vec3(.65,.74,.82),vec3(.97,.96,.89),tone)*mix(.23,1.,light);
 col=mix(col,vapor,cloud*(.50+.47*ink));
 float night=smoothstep(.14,.62,-sun.y);
 col*=1.-.57*night*(1.-stars)*(smoothstep(.031,.065,dist));if(orbit>.0)col=mix(col,galaxy(d),orbit);gl_FragColor=vec4(col,1.);}`,
    }),
  );
  const sea = new T.Mesh(
    new T.SphereGeometry(radius, 256, 144),
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      lights:true,
      uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms},
      vertexShader:`
        #include <common>
        #include <shadowmap_pars_vertex>
        varying vec3 local;
        varying vec3 p;
        void main(){
          local=position;
          vec3 transformedNormal=normalMatrix*normal;
          vec4 worldPosition=modelMatrix*vec4(position,1.);
          vec4 mvPosition=viewMatrix*worldPosition;
          p=worldPosition.xyz;
          gl_Position=projectionMatrix*mvPosition;
          #include <shadowmap_vertex>
        }`,
      fragmentShader: `
        #include <common>
        #include <bsdfs>
        #include <lights_pars_begin>
        #include <shadowmap_pars_fragment>
        #include <shadowmask_pars_fragment>
        varying vec3 local;varying vec3 p;uniform float time,light;${noise}
 uniform vec4 impacts[8];uniform float strength[8];uniform mat4 modelMatrix;
 // The derivative of each travelling wave tilts the reflection on the sphere.
 vec3 waveSlope(vec3 point, vec3 direction, float frequency, float amplitude, float phase){
   vec3 axis=normalize(direction);
   float angle=frequency*dot(point,axis)-sqrt(9.81*frequency)*time+phase;
   return axis*(frequency*amplitude*cos(angle));
 }
 uniform vec3 sun; uniform mat4 hullInverse;void main(){vec3 hull=(hullInverse*vec4(p,1.)).xyz;float curve=pow(max(0.,cos(hull.z*1.5708/1.9)),.66);float level=(hull.y+.22-(1.-curve)*.29)/.63;float halfWidth=.034+curve*(.3+.43*clamp(level,0.,1.));if(abs(hull.z)<1.88 && abs(hull.x)<halfWidth && level>=0.&&level<1.)discard;vec2 q=local.xz+local.y*.32;float n=fbm(q*vec2(.21,1.7)+vec2(time*.37,time*.92));float farFade=smoothstep(15.,120.,distance(cameraPosition,p));vec3 c=mix(vec3(.18,.57,.61),vec3(.46,.71,.75),farFade);
 float pond=1.-smoothstep(4.,8.,distance(local,vec3(17.3,54.,12.9)));c=mix(c,vec3(.32,.61,.53),pond*.72);vec3 radial=normalize(local);
 vec3 slope=waveSlope(local,vec3(.8,.23,.4),.95,.082,1.2*n);
 slope+=waveSlope(local,vec3(.74,-.48,.62),2.3,.031,2.1*n);
 slope+=waveSlope(local,vec3(-.3,.7,.62),4.7,.012,n);
 float detail=1.-smoothstep(.3,1.6,length(fwidth(local)));
 slope+=detail*waveSlope(local,vec3(.56,.37,-.6),9.1,.005,1.7*n);
 slope*=mix(1.,.28,pond);
 for(int i=0;i<8;i++){
   float age=time-impacts[i].w;
   if(age<0.||age>3.8)continue;
   vec3 delta=local-impacts[i].xyz;float r=length(delta);
   float front=r-1.28*age;
   float packet=exp(-front*front/(.032+.065*age)-.85*age);
   slope+=delta/max(.025,r)*cos(16.*front+.4*n)*packet*strength[i]*.34;
 }
 vec3 tangentSlope=slope-radial*dot(radial,slope);
 vec3 normal=normalize(mat3(modelMatrix)*(radial-tangentSlope));
 vec3 viewDir=normalize(cameraPosition-p);
 float fresnel=pow(1.-clamp(dot(normal,viewDir),0.,1.),3.);
 float grazing=pow(1.-clamp(dot(normal,viewDir),0.,1.),4.);
 vec3 reflection=mix(vec3(.46,.62,.70),vec3(.71,.80,.81),n);
 if(gl_FrontFacing)c=mix(c,reflection,.64*fresnel);
 float opacity=mix(.68+.29*farFade,.37,pond);
 if(gl_FrontFacing)opacity=mix(opacity,.99,grazing);
 float shine=pow(max(0.,dot(normal,normalize(viewDir+normalize(vec3(sun.x,abs(sun.y),sun.z))))),52.);
 c+=vec3(.95,.83,.61)*shine*.85*getShadowMask();gl_FragColor=vec4(c*mix(.65,1.,getShadowMask())*mix(.33,1.,light)*mix(.54,1.,light),opacity);}`,
    }),
  );
  sea.receiveShadow=true;
  sea.material.forceSinglePass = true;
  sea.renderOrder = 2;
  return { sky, sea, uniforms };
}
