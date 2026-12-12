import {capillaries} from "./capillary.js";
import {swellShader,windAxis} from "./waves.js";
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
      uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...uniforms,seabed:{value:seabed()},chop:{value:capillaries()}},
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
 uniform sampler2D chop; uniform float tide;
 varying vec3 swellSlope;varying float swell;uniform bool submerged;
 uniform vec4 impacts[8];uniform float strength[8];uniform mat4 modelMatrix;uniform sampler2D seabed;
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
   float arm=abs(hull.x)-(.246+along*.332+.038*sin(9.*along-tide*7.3631));
   float packet=exp(-arm*arm*(86./max(1.,along)))*smoothstep(0.,.74,along)*(1.-smoothstep(1.,6.,along));
   float stern=exp(-hull.x*hull.x*3.)*smoothstep(2.94,3.6,along)*(1.-smoothstep(3.8,6.4,along));
   wash+=push*(packet+stern*.7);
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
 float footprint=length(fwidth(local));
 // Follow the main swell around the planet. The transverse coordinate
 // makes exactly 48 turns, so there is no meridian through the ocean.
 vec3 windAxis=${windAxis};
 vec3 tangent=normalize(windAxis-dot(windAxis,radial)*radial);
 vec3 crossWind=cross(radial,tangent);
 vec3 east=normalize(cross(windAxis,vec3(0.,0.,1.)));
 vec3 north=cross(windAxis,east);
 vec2 waterUv=vec2(asin(clamp(dot(radial,windAxis),-1.,1.)),atan(dot(radial,north),dot(radial,east)))*(48./6.2831853);
 // Keep texture gradients continuous across atan's branch cut.
 vec2 dx=dFdx(waterUv),dy=dFdy(waterUv);
 dx.y-=48.*round(dx.y/48.);dy.y-=48.*round(dy.y/48.);
 vec4 ripplesA=textureGrad(chop,waterUv-vec2(.17578125,.01171875)*tide,dx,dy);
 vec4 ripplesB=textureGrad(chop,waterUv*2.+vec2(-.2421875,.078125)*tide,dx*2.,dy*2.);
 vec4 breeze=textureGrad(chop,waterUv*.25-vec2(.05859375,.00390625)*tide,dx*.25,dy*.25);
 vec4 grain=textureGrad(chop,waterUv*5.+vec2(-.37109375,-.0625)*tide,dx*5.,dy*5.);
 float n=ripplesA.b, m=breeze.a;
 float shallow=1.-smoothstep(.0,3.1,depth);
 float rough=(.73+.54*breeze.b)*mix(1.,.35,pond)*mix(1.,.74,shallow);
 vec2 ripples=((ripplesA.rg-.5)*vec2(.336,.387)+(ripplesB.gr-.5)*.176+(breeze.rg-.5)*.118+(grain.rg-.5)*.106)*rough;
 vec3 slope=swellSlope+tangent*ripples.x+crossWind*ripples.y;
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
 float fresnel=.029+.971*pow(1.-facing,4.18);
 float grazing=1.-clamp(dot(up,viewDir),0.,1.);
 vec3 sunDir=normalize(sun.y<-.08?-sun:sun);
 float lit=max(0.,dot(normal,sunDir));
 float dusk=1.-smoothstep(.02,.45,abs(sun.y));
 float night=smoothstep(.14,.62,-sun.y);
 float shadow=getShadowMask();
 // Light reflected from the bottom diminishes continuously with path
 // length. A wave face retains a little of the turquoise transmitted light.
 float optical=max(.0,depth)/(.79+.21*facing);
 vec3 bottom=vec3(.58,.832,.758),lagoon=vec3(.067,.603,.639),blue=vec3(.017,.181,.297);
 vec3 c=mix(blue,lagoon,exp(-max(0.,optical-1.35)*.164));
 c=mix(c,bottom,exp(-optical*1.51));
 c=mix(c,vec3(.269,.573,.475),pond*.69);
 float backlight=max(0.,dot(-viewDir,sunDir));
 float rise=smoothstep(-.28,.79,swell);
 float facets=clamp(.52+3.47*ripples.x+1.4*ripples.y+.098*(grain.b-.5),0.,1.);
 c+=vec3(.038,.094,.091)*facets*(.44+.56*m);
 c*=.862+.164*lit;
 c+=vec3(.002,.102,.089)*rise*(.42+.58*backlight);
 c+=vec3(.006,.058,.066)*smoothstep(-.24,.25,dot(swellSlope,tangent))*(1.-shallow);
 float dim=mix(.167,1.,light);
 c*=mix(.72,1.,shadow)*dim;
 float opacity=mix(.44,.997,1.-exp(-optical*.666));
 opacity=mix(opacity,.38,pond);
 if(!submerged){
   // A rough sky reflection has a broad response at grazing angles. Use
   // the local vertical to account for the globe falling away from the eye.
   vec3 r=reflect(-viewDir,normal);
   float skyHeight=max(.0,dot(r,up));
   vec3 horizon=mix(vec3(.117,.166,.258),mix(vec3(.737,.843,.907),vec3(.99,.737,.57),dusk),light);
   vec3 zenith=mix(vec3(.036,.06,.149),vec3(.11,.383,.659),light);
   vec3 skyColor=mix(horizon,zenith,smoothstep(.04,.85,skyHeight));
   skyColor+=vec3(.074,.066,.054)*light*m;
   c=mix(c,skyColor*(1.-.45*night),.87*fresnel);
   c=mix(c,horizon,.088*pow(grazing,2.1));
   opacity=mix(opacity,1.,max(fresnel,pow(grazing,3.)));
   // Broad sheen and small, filtered flecks of sunlight. Filter the glints
   // independently of the swells so distant water does not flash white.
   vec3 h=normalize(viewDir+sunDir);
   float NoH=clamp(dot(normal,h),.0,1.);
   float spread=smoothstep(.011,.24,footprint);
   float spec=pow(NoH,mix(1270.,287.,spread))*mix(1.9,.39,spread)+pow(NoH,73.)*.205;
   vec3 glint=mix(vec3(.38,.493,.65),mix(vec3(1.,.923,.75),vec3(1.,.571,.267),dusk),light);
   c+=glint*spec*shadow*(.62+.38*light);
   opacity=max(opacity,min(1.,spec));
   // Thin, broken whitewater at the wash line and dissolving boat wakes.
   // Deep swell is a rolling sheet, with no foam painted on its high points.
   float chopValue=.33*ripplesB.a+.291*n+.22*m+.159*grain.a;
   // A narrow moving glint outlines a curl as it reaches shallow water.
   float band=sin(depth*10.1+2.7*breeze.a+ripplesB.g-tide*1.718058);
   float curl=smoothstep(.62,.99,band)*(1.-smoothstep(.45,1.74,depth))*(1.-pond);
   c+=vec3(.08,.108,.106)*curl*light;
   float foamMask=smoothstep(.27,.662,chopValue);
   float swash=.094*sin(tide*1.37445+4.*m)+.06*(n-.5);
   float beach=1.-smoothstep(.007,.194,depth+swash);
   float lace=1.-smoothstep(.023,.117,abs(depth+swash-.34-.155*breeze.b));
   float surf=(beach*(.48+.52*foamMask)+lace*foamMask*.686+curl*foamMask*.13)*(1.-pond);
   float spray=clamp(churn*(.311+.91*foamMask),0.,1.);
   float foam=max(surf,spray)*(1.-smoothstep(.17,.69,footprint));
   c=mix(c,vec3(.913,.966,.941)*mix(.23,1.,light),foam*.94);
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
