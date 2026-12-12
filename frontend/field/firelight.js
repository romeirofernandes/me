import * as T from "three";

// Integrate a small volume so a flame has depth from every seat around the ring.
export function firelight(){
  const clock={value:0},samples={value:32};
  const flame=new T.Mesh(new T.BoxGeometry(1.42,1.42,1.42),new T.ShaderMaterial({
    uniforms:{clock,samples},transparent:true,depthWrite:false,
    vertexShader:`varying vec3 entry; varying vec3 eye;
    void main(){entry=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 entry;varying vec3 eye;uniform float clock;uniform int samples;
    float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
    float noise3(vec3 p){
      vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
      return mix(mix(mix(hash(i),hash(i+x),f.x),mix(hash(i+y),hash(i+x+y),f.x),f.y),
                 mix(mix(hash(i+z),hash(i+z+x),f.x),mix(hash(i+y+z),hash(i+x+y+z),f.x),f.y),f.z);
    }
    void main(){
      vec3 dir=normalize(entry-eye);
      // Exactly parallel centre rays still travel through the whole flame.
      vec3 farFace=mix(vec3(-.71),vec3(.71),step(vec3(0.),dir));
      vec3 exitDist=abs(farFace-entry)/max(abs(dir),vec3(.000001));
      float stepLen=min(2.4,min(exitDist.x,min(exitDist.y,exitDist.z)))/float(samples);
      vec3 sum=vec3(0);float alpha=0.;
      float offset=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      for(int i=0;i<36;i++){
        if(i>=samples||alpha>.987)break;
        vec3 p=entry+dir*(float(i)+offset)*stepLen;
        float h=clamp((p.y+.71)/1.42,0.,1.);
        vec2 drift=vec2(.095*sin(6.*h-2.4*clock)+.10*h,.08*sin(8.*h+2.*clock))*h;
        vec3 adv=vec3(p.x*5.2,p.y*3.8-clock*2.7,p.z*5.2);
        float base=noise3(adv);
        float flicker=noise3(adv*2.73+vec3(11.,-clock,13.));
        float n=base*.694+.306*flicker;
        vec2 q=p.xz-drift;
        q+=vec2(.079,-.071)*(n-.5)*h;
        float fuel=.249*(1.-h)-length(q)+.35*(n-.5);
        for(int j=0;j<3;j++){
          float a=float(j)*2.094+.4;
          vec2 stem=vec2(cos(a),sin(a))*(.26-.11*h)
            +.09*h*vec2(sin(9.*h+clock*3.+a),cos(7.*h-clock*2.+a));
          float height=.66+.18*sin(2.6*clock+a);
          float taper=1.-h/height;
          fuel=max(fuel,.174*taper-length(q-stem)+.26*(n-.44));
        }
        float heat=smoothstep(-.018,.062,fuel);
        float glow=heat*smoothstep(0.,.09,h)*(1.-smoothstep(.82,1.,h));
        float edge=1.-smoothstep(.019,.084,fuel);
        vec3 tint=mix(vec3(.98,.24,.034),vec3(1.,.732,.197),heat);
        tint=mix(tint,vec3(.46,.47,1.),edge*(1.-smoothstep(.11,.28,h))*.72);
        tint=mix(tint,vec3(1.,.93,.56),smoothstep(.044,.155,fuel)*(1.-.42*h));
        tint+=.093*flicker*vec3(.57,.53,.26);
        float density=1.-exp(-glow*stepLen*11.1);
        sum+=(1.-alpha)*density*tint;alpha+=(1.-alpha)*density;
      }
      if(alpha<.012)discard;
      gl_FragColor=vec4(sum/max(.001,alpha),alpha);
    }`
  }));
  flame.position.y=.88;flame.userData.noShadow=true;flame.renderOrder=3;
  const smoke=new T.BufferGeometry(), count=22, positions=new T.Float32BufferAttribute(new Float32Array(count*3),3);
  smoke.setAttribute("position",positions);
  smoke.setAttribute("seed",new T.Float32BufferAttribute(Array.from({length:count},(_,i)=>i*.618),1));
  const plume=new T.Points(smoke,new T.ShaderMaterial({
    uniforms:{clock},transparent:true,depthWrite:false,
    vertexShader:`attribute float seed;uniform float clock;varying float age;
    void main(){age=fract(seed+clock*.19);vec3 p=position;
      p.x+=.06*sin(seed*81.+age*6.)+age*age*.72;p.z+=.12*sin(age*8.+seed*60.);
      p.y+=.95+age*2.65;vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;gl_PointSize=clamp((.22+age*.77)*projectionMatrix[1][1]*410./max(.4,-mv.z),1.,140.);}`,
    fragmentShader:`varying float age;void main(){float r=length(gl_PointCoord-.5)*2.;
      float opacity=(1.-smoothstep(.0,1.,r))*sin(age*3.14159)*.115;
      gl_FragColor=vec4(.52,.49,.46,opacity);}`
  }));
  plume.frustumCulled=false;plume.renderOrder=4;
  return {flame,plume,clock,samples};
}
