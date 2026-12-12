// Display-space radiance shared by the dome, water and canopy.
// Elevation is measured from the visible horizon of the little planet.
export const skyLight=`
// Rotate a ray into the tangent frame, then move the base of the sky to
// the visible limb. A conformal shift preserves the shape of cloud towers.
vec3 levelRay(vec3 d,vec3 up){
  vec3 a=cross(up,vec3(0.,1.,0.));
  return d+cross(a,d)+cross(a,cross(a,d))/max(.01,1.+up.y);
}
vec3 horizonRay(vec3 d,float scale){
  float dip=sqrt(max(0.,1.-scale*scale));
  return normalize(vec3(scale*d.x,d.y+dip,scale*d.z));
}
vec3 skylight(float elevation,float sunY,float towards){
  float h=max(0.,elevation);
  float daylight=smoothstep(-.222,.157,sunY);
  float warmth=smoothstep(-.23,-.035,sunY)*(1.-smoothstep(.031,.38,sunY));
  float haze=exp(-3.93*h);
  float forward=pow(max(0.,towards),3.);
  vec3 horizon=mix(vec3(.12,.185,.278),vec3(.814,.879,.913),daylight);
  horizon=mix(horizon,mix(vec3(.862,.635,.597),vec3(1.,.733,.446),forward),warmth*.89);
  vec3 zenith=mix(vec3(.011,.036,.097),vec3(.089,.289,.562),daylight);
  vec3 sky=mix(zenith,horizon,haze);
  sky+=vec3(.036,.105,.129)*daylight*4.*h*(1.-h);
  sky+=vec3(.097,.069,.052)*warmth*(1.-haze);
  sky+=vec3(.127,.092,.063)*daylight*forward;
  sky+=vec3(.051,.057,.068)*smoothstep(-.41,-.16,sunY)*(1.-smoothstep(-.16,.02,sunY));
  return sky;
}

// The bake stores optical depth, overhead illumination and a signed
// side-light term. Keep the brightest part of the curve for the thin,
// backlit fringe instead of saturating the entire face of a cloud.
vec3 cloudLight(vec3 sampleCloud,float lightSide,float towards,float sunY){
  float day=smoothstep(-.189,.062,sunY);
  float dusk=smoothstep(-.24,-.062,sunY)*(1.-smoothstep(.014,.34,abs(sunY)));
  float forward=max(0.,towards);
  float cover=sampleCloud.r;
  float lit=clamp((sampleCloud.g+1.05*(sampleCloud.b-.502)*lightSide)/max(.062,cover),0.,1.);
  float edge=1.-smoothstep(.05,1.,cover);
  vec3 shade=mix(vec3(.052,.085,.172),vec3(.555,.635,.749),day);
  vec3 white=mix(vec3(.168,.229,.346),vec3(.995,.987,.962),day);
  shade=mix(shade,vec3(.47,.376,.506),dusk*.86);
  white=mix(white,mix(vec3(.985,.646,.489),vec3(1.,.845,.593),forward),dusk);
  float scatter=mix(lit,smoothstep(.0,1.03,lit),.56);
  vec3 cloud=mix(shade,white,scatter);
  vec3 glow=mix(vec3(1.,.934,.817),vec3(1.,.547,.202),dusk);
  float silver=pow(forward,9.)*day;
  cloud+=glow*(lit*(.032+.051*silver)+edge*silver*(.18+.23*lit));
  vec3 high=max(vec3(.0),cloud-.91);
  return cloud-high+.09*high/(.09+high);
}

float cloudWeight(float cover,float h){
  return cover*smoothstep(.002,.12,h)*(.59+.41*smoothstep(.0,.37,h));
}

// Reflections need only a filtered sample of the same formation. Choose a
// mip level based on surface roughness, with no second scene render.
vec3 reflectedSky(sampler2D clouds,vec3 r,vec3 sun,float turn,float weather,float lod){
  float h=clamp(r.y,0.,1.);
  float towards=dot(r,sun);
  vec2 uv=vec2(.5+(atan(r.x,r.z+.000001)+turn)/6.283185+weather/1256.637061,asin(h)*.63661977);
  vec3 volume=textureLod(clouds,uv,lod).rgb;
  float side=dot(sun.xz,r.zx*vec2(1.,-1.))/max(.01,length(r.xz));
  return mix(skylight(h,sun.y,towards),cloudLight(volume,side,towards,sun.y),cloudWeight(volume.r,h));
}
`;
