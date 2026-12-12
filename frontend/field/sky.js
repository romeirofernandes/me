import * as T from "three";
import cloudMap from "./assets/clouds.webp?url";

// Display-space radiance shared by the dome and the ocean reflection.
// Elevation is measured from the visible horizon of the little planet.
export const skyLight=`
vec3 skylight(float elevation,float sunY,float towards){
  float h=max(0.,elevation);
  float daylight=smoothstep(-.222,.157,sunY);
  float warmth=smoothstep(-.23,-.035,sunY)*(1.-smoothstep(.031,.38,sunY));
  float haze=exp(-3.93*h);
  float forward=pow(max(0.,towards),3.);
  vec3 horizon=mix(vec3(.12,.185,.278),vec3(.802,.882,.913),daylight);
  horizon=mix(horizon,mix(vec3(.862,.635,.597),vec3(1.,.733,.446),forward),warmth*.89);
  vec3 zenith=mix(vec3(.011,.036,.097),vec3(.119,.338,.604),daylight);
  vec3 sky=mix(zenith,horizon,haze);
  sky+=vec3(.044,.119,.136)*daylight*4.*h*(1.-h);
  sky+=vec3(.097,.069,.052)*warmth*(1.-haze);
  sky+=vec3(.132,.102,.073)*daylight*forward;
  sky+=vec3(.051,.057,.068)*smoothstep(-.41,-.16,sunY)*(1.-smoothstep(-.16,.02,sunY));
  return sky;
}
`;

const noise=`
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.07)*.28+noise(p*4.1)*.12+noise(p*8.)*.05;}
float starLayer(vec2 uv,float scale,float cutoff){
  vec2 g=uv*scale,cell=floor(g);
  vec2 offset=vec2(hash(cell+17.),hash(cell+85.))*.72+.14;
  float r=length(fract(g)-offset);
  return step(cutoff,hash(cell))*(1.-smoothstep(.012,.16,r));
}
vec3 galaxy(vec3 d){
  vec2 uv=vec2(atan(d.x,d.z)/6.283185+.5,asin(clamp(d.y,-1.,1.))/3.14159+.5);
  float lat=dot(d,normalize(vec3(.32,.73,-.57)));
  vec2 dustUV=vec2(dot(d,vec3(1.,.2,.6)),dot(d,vec3(-.5,.8,.3)))*5.;
  float dust=fbm(dustUV*2.8),band=exp(-pow(abs(lat+.08*(dust-.5))*5.8,2.));
  vec3 bg=vec3(.012,.019,.047)+vec3(.16,.118,.23)*band*(.2+dust)*fbm(dustUV*9.);
  bg+=vec3(.09,.135,.18)*exp(-abs(lat)*12.)*smoothstep(.43,.72,dust);
  vec3 stars=vec3(.79,.84,1.)*starLayer(uv,520.,.90)+vec3(.96,.80,.63)*starLayer(uv,175.,.95);
  return bg+stars;
}
float meteor(vec2 uv){
  float cycle=floor(time/21.),age=mod(time,21.)-3.;
  if(age<0.||age>1.)return 0.;
  float angle=6.28318*hash(vec2(cycle,3.));
  vec2 radial=vec2(cos(angle),sin(angle)),axis=normalize(radial*.65+vec2(-radial.y,radial.x));
  vec2 head=radial*(.32+.45*hash(vec2(cycle,7.)))+axis*age*.20;
  vec2 offset=uv-head;
  float tail=-dot(offset,axis),width=abs(dot(offset,vec2(-axis.y,axis.x)));
  float trail=(1.-smoothstep(.0006,.003,width))*smoothstep(-.003,.003,tail)*(1.-smoothstep(.0,.12,tail));
  return trail*smoothstep(0.,.12,age)*(1.-smoothstep(.66,.98,age));
}
`;

export function skydome(uniforms){
  const clouds=new T.TextureLoader().load(cloudMap);
  clouds.wrapS=T.RepeatWrapping;
  uniforms.clouds={value:clouds};
  return new T.Mesh(new T.SphereGeometry(430,30,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{sun:{value:new T.Vector3()},time:uniforms.time,orbit:{value:0},weather:uniforms.weather,clouds:uniforms.clouds},
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 dir;
      uniform float time,orbit,weather;
      uniform vec3 sun;
      uniform sampler2D clouds;
      uniform mat4 modelMatrix;
      ${skyLight}
      ${noise}
      void main(){
        vec3 d=normalize(dir);
        vec3 ray=normalize((modelMatrix*vec4(d,0.)).xyz);
        vec3 center=vec3(0.,-58.,0.)-cameraPosition;
        float distanceToCenter=length(center);
        // Measure the actual limb of the globe, including the chase camera
        // offset. Keep cloud bases near it while climbing from the beach.
        vec3 vertical=(-center/distanceToCenter)*mat3(modelMatrix);
        vec3 axis=cross(vertical,vec3(.0,1.,.0));
        vec3 local=d+cross(axis,d)+cross(axis,cross(axis,d))/max(.01,1.+vertical.y);
        // A conformal shift moves the cloud base to the geometric horizon
        // without elongating the towers at the sides of a wide lens.
        float dip=sqrt(max(0.,1.-3364./(distanceToCenter*distanceToCenter)));
        float el=clamp((local.y+dip)/max(.001,1.+local.y*dip),-1.,1.);
        float h=max(0.,el);
        vec3 sphere=normalize(vec3(local.x,local.y+dip,local.z)*vec3(58./distanceToCenter,1.,58./distanceToCenter));
        float altitude=asin(h)*.63661977;
        float towards=dot(sphere,sun);
        vec3 c=skylight(h,sun.y,towards);
        float daytime=smoothstep(-.189,.062,sun.y);
        float warm=1.-smoothstep(.014,.34,abs(sun.y));
        float dusk=smoothstep(-.24,-.062,sun.y)*warm;
        float sunDistance=length(sphere-sun)*mix(1.,58./distanceToCenter,.55);
        float forward=max(.0,towards);
        vec3 glow=mix(vec3(1.,.909,.697),vec3(1.,.547,.202),dusk);
        c+=glow*daytime*(.196*exp(-4.7*sunDistance)+.347*exp(-15.*sunDistance)+.62*exp(-51.*sunDistance));
        c=mix(c,mix(vec3(1.,1.,.965),vec3(1.,1.,.968),dusk),(1.-smoothstep(.012,.0145,sunDistance))*daytime);
        if(sun.y<-.086){
          float dark=1.-smoothstep(-.289,-.086,sun.y);
          vec2 st=sphere.xz/(1.+h);
          float stars=starLayer(st,224.,.975)*.77+starLayer(st,112.,.986);
          c+=dark*smoothstep(.029,.27,h)*vec3(.86,.936,1.)*(stars+meteor(st));
          float r=length(sphere+sun);
          c+=vec3(.232,.342,.523)*dark*(.32*exp(-5.*r)+.6*exp(-32.*r));
          if(r<.026){
            vec3 side=normalize(cross(-sun,vec3(.0,1.,0.)));
            vec2 xy=vec2(dot(sphere,side),dot(sphere,cross(side,-sun)))/.023;
            float limb=sqrt(max(.0,1.-dot(xy,xy)));
            float phase=smoothstep(-.068,.089,limb*.6+xy.x*.8);
            float maria=fbm(xy*3.+17.);
            vec3 rock=vec3(.85,.897,.986)*(.82+.33*maria)*(.83+.17*limb);
            c=mix(c,mix(vec3(.134,.18,.264),rock,phase),(1.-smoothstep(.022,.024,r))*dark);
          }
        }
        // Optical depth, overhead light and the signed side-light term
        // integrated through a volume by tools/cloud-bake.cpp.
        float az=atan(local.x,local.z);
        float drift=weather/1256.637061;
        float eddy=sin(az*4.+weather*.02)*sin(weather*.015+altitude*13.);
        vec2 cloudUv=vec2(.5+az/6.283185+drift+.00083*eddy,altitude+.0026*eddy*(1.-altitude));
        vec2 dx=dFdx(cloudUv),dy=dFdy(cloudUv);
        dx.x-=round(dx.x);dy.x-=round(dy.x);
        vec3 sampleCloud=textureGrad(clouds,cloudUv,dx,dy).rgb;
        float cover=sampleCloud.r;
        float visibility=smoothstep(.002,.12,h);
        float lightSide=dot(sun,vec3(cos(az),0.,-sin(az)));
        float lit=(sampleCloud.g+1.1*(sampleCloud.b-.502)*lightSide)/max(.059,cover);
        lit=clamp(lit,0.,1.);
        vec3 shade=mix(vec3(.052,.085,.172),vec3(.594,.673,.775),daytime);
        vec3 white=mix(vec3(.168,.229,.346),vec3(1.,.994,.963),daytime);
        shade=mix(shade,vec3(.47,.376,.506),dusk*.86);
        white=mix(white,mix(vec3(.985,.646,.489),vec3(1.,.845,.593),forward),dusk);
        vec3 cloud=mix(shade,white,smoothstep(.019,.758,lit));
        float silver=pow(forward,9.)*daytime;
        cloud+=glow*(.061+.58*silver)*lit;
        cloud+=glow*silver*(1.-smoothstep(.04,1.,cover))*.36;
        // Distant banks dissolve into haze rather than clipping to a line.
        c=mix(c,cloud,cover*visibility*(.59+.41*smoothstep(.0,.37,h)));
        if(orbit>0.){
          float gap=length(cross(center,ray))-61.;
          float halo=exp(-abs(gap)*.135)*step(0.,dot(center,ray));
          c=mix(c,galaxy(d)+vec3(.17,.45,.78)*halo*mix(.28,.82,daytime),orbit);
        }
        gl_FragColor=vec4(c,1.);
      }`
  }));
}
