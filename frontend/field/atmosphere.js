import { radius } from "./planet.js";
import * as T from "three";
const noise = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.07)*.28+noise(p*4.1)*.12+noise(p*8.)*.05;}
`;
export function atmosphere() {
  const uniforms = {
    time: { value: 0 }, hullInverse:{value:new T.Matrix4()},
    sun: { value: new T.Vector3() },
    light: { value: 1 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(430, 30, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;uniform vec3 sun;uniform float time,light;${noise}
 void main(){vec3 d=normalize(dir);float h=max(0.,d.y),dusk=1.-smoothstep(.0,.45,abs(sun.y));
 vec3 low=mix(vec3(.21,.23,.36),mix(vec3(.83,.9,.88),vec3(1.,.77,.62),dusk),light);
 vec3 high=mix(vec3(.045,.075,.18),vec3(.29,.59,.78),light);
 vec3 col=mix(low,high,smoothstep(-.025,.78,h));
 float stars=step(.998,hash(floor(d.xz/(.7+h)*480.)))*(1.-light)*smoothstep(.04,.3,h);
 col+=stars;vec3 orb=sun.y<-.08?-sun:sun;float dist=length(d-orb);
 col+=vec3(.98,.76,.44)*exp(-dist*13.)*.25;col=mix(col,vec3(1.,.94,.79),1.-smoothstep(.032,.037,dist));
 vec2 p=d.xz/(.06+h)*2.+vec2(time*.051,0.);float n=fbm(p+vec2(.06*sin(time*.09+p.y),time*.011));
 float cover=smoothstep(.50,.55,n)*smoothstep(.015,.13,h);
 vec3 cloud=mix(vec3(.64,.73,.81),vec3(1.,.97,.89),floor(clamp((n-.50)*5.,0.,1.)*5.)/5.);
 col=mix(col,cloud*mix(.28,1.,light),cover*.91);gl_FragColor=vec4(col,1.);}`,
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
 uniform vec3 sun; uniform mat4 hullInverse;void main(){vec3 hull=(hullInverse*vec4(p,1.)).xyz;float curve=pow(max(0.,cos(hull.z*1.5708/1.9)),.66);float level=(hull.y+.22-(1.-curve)*.29)/.63;float halfWidth=.034+curve*(.3+.43*clamp(level,0.,1.));if(abs(hull.z)<1.88 && abs(hull.x)<halfWidth && level>=0.&&level<1.)discard;vec2 q=local.xz+local.y*.32;float n=fbm(q*vec2(.21,1.7)+vec2(time*.37,time*.92));float farFade=smoothstep(15.,120.,distance(cameraPosition,p));vec3 c=mix(vec3(.18,.57,.61),vec3(.46,.71,.75),farFade);
 float pond=1.-smoothstep(4.,8.,distance(local,vec3(17.3,54.,12.9)));c=mix(c,vec3(.32,.61,.53),pond*.72);float swell=sin(dot(q,vec2(.62,.38))+time*1.05+2.2*n);
 float chop=cos(dot(q,vec2(-.42,1.27))-time*1.53+n*3.);
 vec3 normal=normalize(normalize(p-vec3(0.,-58.,0.))+vec3(.12*swell,.0,.10*chop));
 vec3 viewDir=normalize(cameraPosition-p);
 float shine=pow(max(0.,dot(normal,normalize(viewDir+normalize(vec3(sun.x,abs(sun.y),sun.z))))),52.);
 c+=.029*swell+.024*chop+vec3(.95,.83,.61)*shine*.85*getShadowMask();c+=smoothstep(.59,.68,n)*(.25-.15*farFade);gl_FragColor=vec4(c*mix(.65,1.,getShadowMask())*mix(.33,1.,light),mix(.68+.29*farFade,.37,pond));}`,
    }),
  );
  sea.receiveShadow=true;
  sea.material.forceSinglePass = true;
  sea.renderOrder = 2;
  return { sky, sea, uniforms };
}
