import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { course } from "./places.js";
import { ground } from "./island.js";

// Local +Z is forward in the island's reflected coordinate system.
// Bake the fixed skins, control surfaces and markings into one draw.
export function createJet() {
  const root=new T.Group(), parts=[], gear=new T.Group(), flames=[];
  const silver=0x8496aa, dark=0x263143, edge=0xc5d1da, orange=0xff5724;
  function skin(g,color) {
    if(g.index)g=g.toNonIndexed();
    g.deleteAttribute("uv");
    const rgb=new T.Color(color), count=g.attributes.position.count;
    const colors=new Float32Array(count*3);
    for(let i=0;i<count;i++)rgb.toArray(colors,i*3);
    g.setAttribute("color",new T.BufferAttribute(colors,3));
    parts.push(g);
  }
  // Join elliptical sections along the spine, with a dropped nose and raised cockpit.
  function loft(x,sections,color) {
    const points=[],indices=[], sides=20;
    for(const [z,y,w,h] of sections){
      const start=points.length/3;
      for(let i=0;i<sides;i++){
        const a=i*2*Math.PI/sides;
        points.push(x+w*Math.cos(a),y+h*Math.sin(a),z);
        const j=start+i,k=start+(i+1)%sides;
        if(start)indices.push(j-sides,k-sides,j,j,k-sides,k);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));
    g.setIndex(indices);g.computeVertexNormals();skin(g,color);
  }
  function panel(side,points,color) {
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points.flatMap(([x,y,z])=>[side*x,y,z]),3));
    g.setIndex(side>0?[0,1,2,0,2,3]:[0,2,1,0,3,2]);g.computeVertexNormals();skin(g,color);
  }
  loft(0,[[-2,0,.05,.06],[-1.42,.02,.47,.19],[0,.03,.54,.29],
    [.96,.04,.34,.28],[1.75,.02,.24,.2],[2.55,-.04,.008,.008]],silver);
  loft(0,[[1.8,.017,.241,.201],[2.57,-.04,.004,.004]],dark);
  const glass=new T.Mesh(new T.SphereGeometry(1,24,14),new T.MeshPhongMaterial({
    color:0x143b55,specular:0xe8ffff,shininess:40,emissive:0x052637}));
  glass.scale.set(.235,.246,.65);glass.position.set(0,.285,1.02);
  glass.rotation.x=.08;root.add(glass);
  // Glazing, hoops, and the two narrow service hatches behind the canopy.
  for(const z of [.64,1.27]){
    const scale=Math.sqrt(1-((z-1.02)/.65)**2);
    skin(new T.TorusGeometry(.245*scale,.016,5,24).translate(0,.285-(z-1.02)*.08,z),dark);
  }
  for(const side of [-1,1]){
    panel(side,[[.03,.337,.37],[.15,.326,.25],[.13,.293,-.57],[.03,.301,-.65]],0x44546a);
    for(let i=0;i<6;i++){
      const z=.2-i*.073,y=.345-i*.002;
      panel(side,[[.05,y,z],[.14,y,z],[.14,y,z-.029],[.05,y,z-.029]],dark);
    }
    // Recessed slats along the wing roots and contrasting inspection panels.
    panel(side,[[.65,.07,.72],[.76,.068,.61],[.82,.064,-.53],[.68,.07,-.51]],0x68798e);
    panel(side,[[.86,.062,.48],[.889,.062,.45],[.93,.06,-.545],[.91,.06,-.54]],0x394960);
    panel(side,[[.87,.061,.17],[1.47,.04,-.22],[1.5,.04,-.61],[.9,.061,-.53]],0x728399);
    panel(side,[[1.53,.043,-.12],[1.56,.042,-.15],[1.54,.043,-.66],[1.51,.043,-.66]],dark);
    panel(side,[[.72,.09,-.57],[1.63,.065,-.71],[1.63,.065,-.742],[.72,.09,-.605]],dark);
    panel(side,[[1.61,.058,-.19],[1.66,.058,-.24],[1.60,.058,-1.01],[1.55,.058,-1.01]],edge);
    for(const [r,c] of [[.213,edge],[.178,dark],[.125,edge],[.083,orange]]){
      skin(new T.CircleGeometry(r,24).rotateX(-Math.PI/2).translate(side*1.19,.089-r*.08,-.29),c);
    }
    for(let i=0;i<12;i++){
      const z=-1.87+i*.025;
      loft(side*.335,[[z,0,.222,.222],[z+.014,0,.222,.222]],i%3?dark:silver);
    }
    const x=side*.335;
    loft(x,[[-1.88,0,.211,.215],[-1.4,.01,.249,.248],[.32,.015,.26,.235],
      [.78,.014,.185,.16],[.81,.014,.01,.01]],0x586e85);
    loft(x,[[-2.07,0,.177,.177],[-1.9,0,.212,.212],[-1.76,0,.226,.226]],dark);
    for(const z of [-2.045,-1.91,-1.79]){
      const r=.19+(z+2.05)*.17;
      loft(x,[[z,0,r,r],[z+.023,0,r,r]],silver);
    }
    panel(side,[[.27,.06,1.28],[1.97,0,-.57],[1.88,0,-1.05],[.28,.06,-.88]],silver);
    panel(side,[[.56,.073,.957],[1.97,.015,-.57],[1.95,.015,-.65],[.52,.075,.88]],edge);
    panel(side,[[.63,.08,-.55],[1.78,.039,-.72],[1.73,.037,-1.025],[.63,.08,-.89]],0x455870);
    panel(side,[[1.73,.045,-.31],[1.97,.04,-.57],[1.88,.04,-1.05],[1.67,.045,-1.02]],orange);
    panel(side,[[.42,.02,-1.02],[1.22,.04,-1.68],[1.13,.04,-2.04],[.4,.02,-1.75]],0x52667c);
    panel(side,[[.38,.12,-.37],[.72,.93,-1.29],[.73,.95,-1.65],[.4,.12,-1.65]],dark);
    panel(side,[[.683,.825,-1.17],[.73,.95,-1.3],[.74,.96,-1.65],[.692,.83,-1.65]],orange);
    panel(side,[[.535,.46,-.795],[.559,.52,-.855],[.577,.52,-1.65],[.553,.46,-1.65]],edge);
    const core=new T.Mesh(new T.CircleGeometry(.169,24),new T.MeshBasicMaterial({color:0xffce83,side:T.DoubleSide}));
    core.position.set(x,0,-2.071);root.add(core);
    const plume=new T.Mesh(new T.CylinderGeometry(.18,.085,1,18,1,true).rotateX(Math.PI/2).translate(0,0,-.5),
      new T.ShaderMaterial({
        transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
        vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 v;void main(){
          float hot=pow(v.y,1.65);
          float rings=.78+.22*cos(34.*v.y);
          gl_FragColor=vec4(mix(vec3(.29,.48,1.),vec3(1.,.43,.11),hot),hot*rings);
        }`
      }));
    plume.material.forceSinglePass=true;
    plume.position.copy(core.position);root.add(plume);flames.push({core,plume});
    const lamp=new T.Mesh(new T.SphereGeometry(.036,8,6),new T.MeshBasicMaterial({color:side<0?0xff3020:0x62ffbb}));
    lamp.position.set(side*1.95,.035,-.62);root.add(lamp);
  }
  const hull=new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({
    vertexColors:true,side:T.DoubleSide,specular:0x53617a,shininess:25}));
  hull.castShadow=true;hull.receiveShadow=true;root.add(hull,gear);
  for(const [x,z] of [[0,1.24],[-.45,-.77],[.45,-.77]]){
    const wheel=new T.Mesh(new T.CylinderGeometry(.136,.136,.1,12).rotateZ(Math.PI/2),new T.MeshLambertMaterial({color:0x212732}));
    const strut=new T.Mesh(new T.CylinderGeometry(.032,.032,.4,6),new T.MeshLambertMaterial({color:edge}));
    wheel.position.set(x,-.45,z);strut.position.set(x,-.27,z);
    gear.add(wheel,strut);
  }
  // Remote jets share the local geometry and materials, without extra effects.
  function remoteModel(){
    const model=new T.Group();
    model.add(hull.clone(),glass.clone());
    return model;
  }
  return {root,remoteModel,update(s,t){
    const f=s.flight, pad=s.parked;
    root.visible=!!(pad || f&&!s.first);
    if(!root.visible)return;
    const p=f?s:pad;
    const floor=ground(p.x,p.z);
    root.position.set(p.x,f?s.y:floor+.64,p.z);
    root.rotation.set(f?-.022*f.climb:0,f?s.yaw:course(pad,pad.house).bearing,f?f.bank:0,"YXZ");
    gear.visible=!f || s.y-floor<6;
    for(const {core,plume} of flames){
      core.visible=plume.visible=!!f;
      if(f)plume.scale.z=.28+f.speed*.089+.055*Math.sin(57*t);
    }
  }};
}
