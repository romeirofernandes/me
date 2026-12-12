import { swellShader } from "./waves.js";
import { radius } from "./planet.js";
import * as T from "three";
import { ground } from "./island.js";
// Water depth below sea level over the whole globe, in metres.
function seabed(){
  const w=512,h=256,data=new Uint16Array(w*h),circuit=2*Math.PI*radius;
  for(let j=0;j<h;j++){
    const z=((j+.5)/h-.5)*Math.PI*radius;
    for(let i=0;i<w;i++)
      data[j*w+i]=T.DataUtils.toHalfFloat(Math.max(-3,Math.min(40,-ground(((i+.5)/w-.5)*circuit,z))));
  }
  const texture=new T.DataTexture(data,w,h,T.RedFormat,T.HalfFloatType);
  texture.wrapS=T.RepeatWrapping;texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}
// A tiny repeating 3D noise field gives foam and ripples an even scale
// anywhere on the globe. Mips filter the fine detail when looking out to sea.
function seaNoise(){
  const side=32, data=new Uint8Array(side**3*4);
  let seed=501;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed>>>24;
  }
  const map=new T.Data3DTexture(data,side,side,side);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}
const noise = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.07)*.28+noise(p*4.1)*.12+noise(p*8.)*.05;}
`;
export function atmosphere() {
  const uniforms = {
    impacts:{value:Array.from({length:8},()=>new T.Vector4(0,0,0,-20))},
    strength:{value:new Float32Array(8)},
    hullMotion:{value:Array.from({length:3},()=>new T.Vector3())},
    tide: {value:0}, submerged: {value:false},
    time: { value: 0 }, hullInverse:{value:Array.from({length:3},()=>new T.Matrix4())},
    sun: { value: new T.Vector3() },
    light: { value: 1 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(430, 30, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {...uniforms,sun:{value:new T.Vector3()},orbit:{value:0}},
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;uniform vec3 sun;uniform float time,light,orbit;uniform mat4 modelMatrix;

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
   float dust=fbm(dustUV*2.8),band=exp(-pow(abs(lat+.08*(dust-.5))*5.8,2.));
   vec3 bg=vec3(.012,.019,.047)+vec3(.16,.118,.23)*band*(.2+dust)*fbm(dustUV*9.);
   bg+=vec3(.09,.135,.18)*exp(-abs(lat)*12.)*smoothstep(.43,.72,dust);
   vec3 stars=vec3(.79,.84,1.)*starLayer(uv,520.,.90)+vec3(.96,.80,.63)*starLayer(uv,175.,.95);
   return bg+stars;
 }
 void main(){vec3 d=normalize(dir);float height=max(0.,cameraPosition.y);
 float dip=smoothstep(10.,38.,height)*.81;
 float h=clamp((d.y+dip)/(1.+dip*.28),0.,1.),dusk=1.-smoothstep(.0,.45,abs(sun.y));
 vec3 low=mix(vec3(.21,.23,.36),mix(vec3(.85,.925,.98),vec3(1.,.77,.62),dusk),light);
 vec3 high=mix(vec3(.045,.075,.18),vec3(.105,.38,.69),light);
 vec3 col=mix(low,high,pow(h,.65));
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
 col+=vec3(1.,.78,.51)*(exp(-dist*8.)*.5+exp(-dist*2.)*.19);col=mix(col,vec3(1.,.94,.79),1.-smoothstep(.032,.037,dist));
 // Broad, drifting cumulus. A little warm paper tone on the lit edges echoes the portfolio sky.
 vec2 p=d.xz/(.18+h)*1.48+vec2(time*.012,time*.002);
 vec2 curl=vec2(noise(p*.74),noise(p*.74+21.));
 float mass=fbm(p+curl*.8)+.095*(noise(p*16.)-.5);
 float vapor=smoothstep(.48,.60,mass)*smoothstep(.016,.16,h);
 float sunward=fbm(p+curl*.8+normalize(sun.xz)*.16);
 float rim=clamp(.45+(mass-sunward)*4.6+(mass-.52)*1.7,0.,1.);
 vec3 cloud=mix(vec3(.51,.65,.79),vec3(1.,.985,.951),rim);
 col=mix(col,cloud*mix(.23,1.,light),vapor*.96);
 float night=smoothstep(.14,.62,-sun.y);
 col*=1.-.57*night*(1.-stars)*(smoothstep(.031,.065,dist));if(orbit>.0){
   vec3 center=vec3(0.,-58.,0.)-cameraPosition;
   vec3 ray=normalize((modelMatrix*vec4(dir,0.)).xyz);
   float gap=length(cross(center,ray))-61.;
   float halo=exp(-abs(gap)*.135)*step(0.,dot(center,ray));
   col=mix(col,galaxy(d)+vec3(.17,.45,.78)*halo*mix(.28,.82,light),orbit);
 }gl_FragColor=vec4(col,1.);}`,
    }),
  );
  const sea = new T.Mesh(
    new T.SphereGeometry(radius, 320, 176),
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      depthWrite: true,
      lights:true,
      uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms,seabed:{value:seabed()},chop:{value:seaNoise()}},
      vertexShader:`
        #include <common>
        #include <shadowmap_pars_vertex>
        ${swellShader}
        varying vec3 local;
        varying vec3 p;
        void main(){
          local=position;
          displace();
          vec3 transformedNormal=normalMatrix*normal;
          vec4 worldPosition=modelMatrix*vec4(position+normal*swell,1.);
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
        varying vec3 local;varying vec3 p;uniform float time,light;
 uniform highp sampler3D chop;
 varying vec3 swellSlope;varying float swell;uniform bool submerged;
 uniform vec4 impacts[8];uniform float strength[8];uniform mat4 modelMatrix;uniform sampler2D seabed;
 // The derivative of each travelling wave tilts the reflection on the sphere.
 float footprint;
 vec3 waveSlope(vec3 point, vec3 direction, float frequency, float amplitude, float phase){
   vec3 axis=normalize(direction);
   float angle=frequency*dot(point,axis)-sqrt(9.81*frequency)*time+phase;
   // Fade ripples shorter than a couple of pixels so distant water never shimmers in bands.
   return axis*(frequency*amplitude*cos(angle))*(1.-smoothstep(.35,1.1,frequency*footprint));
 }
 uniform vec3 sun, hullMotion[3]; uniform mat4 hullInverse[3];
 void main(){
 float wash=0.;
 for(int boat=0;boat<3;boat++){
   vec3 hull=(hullInverse[boat]*vec4(p,1.)).xyz;
   if(abs(hull.z)>5. || abs(hull.x)>2.6)continue;
   vec3 motion=hullMotion[boat];
   float push=min(1.,abs(motion.x)*.24);
   float along=1.53-sign(motion.x)*hull.z;
   // The two arms of a small bow wave open out behind the moving hull.
   float arm=abs(hull.x)-(.36+along*.30);
   wash+=push*exp(-arm*arm*16.)*smoothstep(0.,.7,along)*(1.-smoothstep(1.,6.,along));
   if(abs(hull.z)>1.9 || abs(hull.x)>1.)continue;
   float curve=pow(max(0.,cos(hull.z*1.5708/1.9)),.66);
   if(hull.z<0.)curve=max(motion.z,curve);
   float level=(hull.y+.22-(1.-curve)*.29)/(.63+motion.y*pow(abs(hull.z)/1.9,2.4));
   float halfWidth=.034+curve*(.3+.43*clamp(level,0.,1.));
   if(level>=0.&&level<1.){
     if(abs(hull.x)<halfWidth)discard;
     wash+=(.24+.76*push)*(1.-smoothstep(0.,.13,abs(hull.x)-halfWidth));
   }
 }
 vec3 radial=normalize(local);
 // Water depth over the seabed, sampled in map longitude and latitude.
 vec2 chart=vec2(atan(radial.x,radial.y)/6.2831853+.5,asin(clamp(radial.z,-1.,1.))/3.1415927+.5);
 float depth=texture2D(seabed,chart).r+swell;
 float dist=distance(cameraPosition,p);
 float pond=1.-smoothstep(11.,14.,distance(local,vec3(17.3,54.,12.9)));
 footprint=length(fwidth(local));
 vec3 flow=vec3(.71,.19,.44)*time;
 vec4 wind=texture(chop,(local-.41*flow)/84.);
 vec4 detail=texture(chop,(local-.63*flow)/16.);
 vec4 ripple=texture(chop,(local.yzx+.31*flow)/5.5);
 float n=dot(detail.rga,vec3(.56,.27,.17));
 float m=dot(wind.rgb,vec3(.66,.21,.13));
 // Swell from several headings, with gusty patches so no single wave train repeats.
 float gust=.55+.9*m;
 vec3 slope=waveSlope(local,vec3(.8,.23,.4),.95,.07*gust,1.2*n);
 slope+=waveSlope(local,vec3(.74,-.48,.62),2.3,.03*gust,2.1*n);
 slope+=waveSlope(local,vec3(-.3,.7,.62),4.7,.012,n+m*3.);
 slope+=waveSlope(local,vec3(.2,-.9,-.35),3.3,.018*gust,4.*m);
 slope+=waveSlope(local,vec3(.56,.37,-.6),9.1,.006,1.7*n);
 slope+=(detail.xyz-.5)*.14+(ripple.xyz-.5)*.26;
 // Waves shorten and calm over the shallows and on the sheltered pond.
 float shallow=1.-smoothstep(.0,2.5,depth);
 slope*=mix(1.,.28,pond)*mix(.84,.55,shallow);
 slope+=swellSlope;
 float churn=wash;
 for(int i=0;i<8;i++){
   float age=time-impacts[i].w;
   if(age<0.||age>3.8)continue;
   vec3 delta=local-impacts[i].xyz;float r=length(delta);
   float front=r-1.28*age;
   float packet=exp(-front*front/(.032+.065*age)-.85*age);
   churn+=packet*strength[i];
   slope+=delta/max(.025,r)*cos(16.*front+.4*n)*packet*strength[i]*.34;
 }
 vec3 tangentSlope=slope-radial*dot(radial,slope);
 vec3 normal=normalize(mat3(modelMatrix)*(radial-tangentSlope));
 vec3 up=normalize(mat3(modelMatrix)*radial);
 vec3 viewDir=normalize(cameraPosition-p);
 float facing=clamp(dot(normal,viewDir),0.,1.);
 // Schlick reflectance for water, about two percent straight down.
 float fresnel=.02+.98*pow(1.-facing,5.);
 float grazing=pow(1.-clamp(dot(up,viewDir),0.,1.),3.);
 // Colour through the water column: turquoise over sand, teal, then deep blue.
 vec3 sand=vec3(.36,.74,.70),teal=vec3(.045,.55,.61),deepBlue=vec3(.018,.16,.32);
 vec3 c=mix(sand,teal,smoothstep(.15,2.6,depth));
 c=mix(c,deepBlue,smoothstep(2.4,11.,depth));
 c=mix(c,vec3(.32,.61,.53),pond*.72);
 // Light scattering in the crests, strongest where the swell tilts towards the sun.
 vec3 sunDir=normalize(vec3(sun.x,abs(sun.y),sun.z));
 float lit=max(0.,dot(normal,sunDir));
 c*=.82+.21*lit+.16*swell;
 c+=vec3(.05,.23,.16)*smoothstep(.08,.93,swell)*(.55+.45*lit);
 c+=vec3(.05,.17,.15)*smoothstep(.02,.07,length(tangentSlope))*(1.-shallow)*.6;
 // Reflect the sky gradient that the sky dome paints above.
 vec3 r=reflect(-viewDir,normal);
 float dusk=1.-smoothstep(.0,.45,abs(sun.y));
 vec3 horizon=mix(vec3(.21,.23,.36),mix(vec3(.85,.925,.98),vec3(1.,.77,.62),dusk),light);
 vec3 zenith=mix(vec3(.045,.075,.18),vec3(.105,.38,.69),light);
 vec3 skyColor=mix(horizon,zenith,smoothstep(-.02,.7,max(0.,r.y)));
 skyColor=mix(skyColor,vec3(.9,.92,.9)*mix(.25,1.,light),.25*smoothstep(.45,.75,m));
 float shadow=getShadowMask();
 // Water lit by the sun or moon; the reflection carries its own day or night brightness.
 float dim=mix(.33,1.,light)*mix(.54,1.,light);
 c*=mix(.7,1.,shadow)*dim;
 float opacity=mix(.5,.985,smoothstep(.2,4.,depth));
 opacity=mix(opacity,.42,pond);
 if(!submerged){
   float night=smoothstep(.14,.62,-sun.y);
   c=mix(c,skyColor*(1.-.45*night),fresnel*.9);
   opacity=mix(opacity,1.,max(fresnel,grazing*.85));
   // A tight sun glint plus a broad sheen; a cool moon path at night.
   vec3 h=normalize(viewDir+sunDir);
   float spec=pow(max(0.,dot(normal,h)),420.)*7.+pow(max(0.,dot(normal,h)),48.)*.35;
   vec3 glint=mix(vec3(.62,.72,.92)*.55,mix(vec3(1.,.93,.78),vec3(1.,.66,.38),dusk),light);
   c+=glint*spec*shadow*smoothstep(.0,.12,abs(sun.y)+.1);
   opacity=max(opacity,min(1.,spec));
   // Foam laps the shoreline in uneven bands that come and go with the swell.
   float surge=.07*sin(time*.9+m*7.);
   float edge=1.-smoothstep(.0,.22+.1*m,depth+surge);
   float lines=smoothstep(.55,.9,sin(depth*26.-time*1.7+m*9.)*.5+.5)*(1.-smoothstep(.2,.75,depth+surge));
   float lace=smoothstep(.33,.71,ripple.a*.67+detail.b*.33);
   float foam=clamp(max(edge*(.6+.4*lace),lines*lace*.8),0.,1.)*(1.-pond)*smoothstep(-.4,-.05,-footprint);
   float crest=smoothstep(.43,.88,swell+.28*(m-.5)) * smoothstep(.27,.73,lace*.56+n*.44);
   foam=max(foam,min(1.,crest*.89+churn*(.35+.65*lace))*(1.-smoothstep(.19,.78,footprint)));
   c=mix(c,vec3(.95,.98,.97)*mix(.3,1.,light),foam*.9);
   opacity=max(opacity,foam*.95);
 }else{
   // Snell’s window and moving bands of reflected light seen from below.
   float farFade=smoothstep(15.,120.,dist);
   float windowLight=smoothstep(.62,.76,dot(-normal,viewDir));
   float sparkle=pow(max(0.,dot(-normal,normalize(viewDir-sunDir))),18.)*.38;
   c=mix(vec3(.06,.27,.34),vec3(.25,.66,.7),.34+.44*lit+.2*m);
   c=mix(c,vec3(.57,.86,.9),.65*windowLight)+sparkle;
   c=mix(c,vec3(.13,.37,.42),farFade)*dim;
   opacity=.91+.08*farFade;
 }
 gl_FragColor=vec4(c,opacity);}`,
    }),
  );
  sea.receiveShadow=true;
  sea.material.forceSinglePass = true;
  sea.renderOrder = 2;
  return { sky, sea, uniforms };
}
