import {oceanGrid} from "./surface-grid.js";
import {skydome,skyLight} from "./sky.js";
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
export function atmosphere() {
  const uniforms = {
    impacts:{value:Array.from({length:8},()=>new T.Vector4(0,0,0,-20))},
    strength:{value:new Float32Array(8)},
    hullMotion:{value:Array.from({length:3},()=>new T.Vector3())},
    tide: {value:0}, submerged: {value:false},
    skyTurn:{value:0},weather:{value:0},time: { value: 0 }, hullInverse:{value:Array.from({length:3},()=>new T.Matrix4())},
    sun: { value: new T.Vector3() },
    light: { value: 1 },
  };
  const sky=skydome(uniforms);
  const sea = new T.Mesh(
    oceanGrid(),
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
 uniform sampler2D chop,clouds; uniform float tide,weather,skyTurn;
 varying vec3 swellSlope;varying float swell;uniform bool submerged;
 uniform vec4 impacts[8];uniform float strength[8];uniform mat4 modelMatrix;uniform sampler2D seabed;
 ${skyLight}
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
   vec3 horizon=skylight(0.,sun.y,dot(r,sun));
   vec3 skyColor=skylight(skyHeight,sun.y,dot(r,sun));
   // Reflect the same cloud bank as the dome, blurred by the capillaries.
   vec3 pivot=cross(up,vec3(0.,1.,0.));
   vec3 reflected=r+cross(pivot,r)+cross(pivot,cross(pivot,r))/max(.01,1.+up.y);
   vec2 cloudUv=vec2(.5+(atan(reflected.x,reflected.z)+skyTurn)/6.283185+weather/1256.637061,
                     asin(clamp(skyHeight,0.,1.))*.63661977);
   vec2 cover=textureLod(clouds,cloudUv,4.7+rough).rg;
   vec3 cloudLight=mix(vec3(.647,.735,.811),vec3(.98,.726,.556),dusk)+.23*cover.y;
   skyColor=mix(skyColor,cloudLight*mix(.23,1.,light),cover.r*smoothstep(.0,.25,skyHeight)*.77);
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
