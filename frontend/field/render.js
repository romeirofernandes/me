import * as T from 'three'
import {terrain,meadow,grove,model} from './landscape.js'
import {atmosphere} from './atmosphere.js'
import {balloon,traveler,wildlife} from './residents.js'
import {ground,pond} from './island.js'
export function createWorld(canvas,sites){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 const scene=new T.Scene(),world=new T.Group();world.scale.z=-1;scene.add(world)
 scene.fog=new T.FogExp2(0xc8dbd9,.006)
 const light=new T.HemisphereLight(0xffefd3,0x9aa68b,1.65),sun=new T.DirectionalLight(0xffebc1,1.45)
 scene.add(light,sun)
 const {sky,sea,uniforms}=atmosphere();scene.add(sky,sea);world.add(terrain(),meadow(),grove())
 const craft=balloon(),player=traveler(),{fish,jelly,sail}=wildlife()
 world.add(craft,player.root,sail);sail.position.set(-28,0,94)
 const school=[],reef=[],birds=[]
 for(let i=0;i<10;i++){const obj=fish.clone();school.push(obj);world.add(obj)}
 for(let i=0;i<55;i++){const obj=jelly.clone();obj.position.set(Math.sin(i*2.4)*(72+i%10),-6-i%10,Math.cos(i*2.4)*(84+i%11));reef.push(obj);world.add(obj)}
 const wing=new T.ConeGeometry(.19,.73,3);wing.rotateZ(Math.PI/2);const plumage=new T.MeshLambertMaterial({color:0x514f59})
 for(let i=0;i<8;i++){const bird=new T.Group();for(const side of [-1,1]){const mesh=new T.Mesh(wing,plumage);mesh.position.x=side*.28;mesh.scale.set(side,.32,.88);bird.add(mesh)}world.add(bird);birds.push(bird)}
 world.add(model(p=>{for(const site of sites){
 const {x,z,kind}=site,y=ground(x,z)
 if(kind==='planter'){for(const side of [-1,1]){p('box',x+side*.7,y+.18,z,.1,.35,1.5,'#926e54');p('box',x,y+.18,z+side*.7,1.5,.35,.1,'#ad8962')}
 for(let j=0;j<10;j++){const a=j*2.4;p('rod',x+.4*Math.cos(a),y+.4,z+.4*Math.sin(a),.025,.8,.025,'#587753');p('rock',x+.4*Math.cos(a),y+.83,z+.4*Math.sin(a),.14,.09,.14,'#e5bb72')}}
 else if(kind==='cairn'||kind==='dial'){for(let j=0;j<3;j++)p('rock',x,y+j*.33,z,.7-j*.12,.34,.69-j*.11,'#9c9e87',0,j);if(kind==='dial')p('tetra',x,y+1,z,.2,.4,.1,'#bb955c')}
 else {p('box',x,y+.85,z,.13,1.7,.13,'#80644e');if(kind==='pennant')p('tetra',x+.32,y+1.56,z,.55,.22,.04,'#df9758');else p('box',x,y+1.4,z,1.02,.48,kind==='mailbox'?.52:.11,kind==='mailbox'?'#ba654b':'#ac8967')}
 }}))
 const camera=new T.PerspectiveCamera(60,1,.055,450),desired=new T.Vector3(),target=new T.Vector3(),eye=new T.Vector3()
 let prev=-1,walk=0,view=null
 return function draw(s,t,hour){
 const w=canvas.clientWidth,h=canvas.clientHeight,px=Math.max(2,Math.ceil(Math.max(w/780,h/480))),rw=Math.ceil(w/px),rh=Math.ceil(h/px)
 if(canvas.width!==rw||canvas.height!==rh){renderer.setSize(rw,rh,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 const dt=prev<0?0:Math.min(.1,t-prev);prev=t
 const theta=(hour-6)*Math.PI/12,day=T.MathUtils.smoothstep(Math.sin(theta),-.2,.29)
 uniforms.light.value=day;uniforms.time.value=t;uniforms.sun.value.set(Math.cos(theta),Math.sin(theta),-.48).normalize()
 sun.position.copy(uniforms.sun.value);sun.position.y=Math.max(.28,Math.abs(sun.position.y));light.intensity=.55+day*1.05;sun.intensity=.42+day*.94;light.color.set(day>.5?0xffeedb:0xa7bee8)
 const cx=Math.sin(s.yaw),cz=Math.cos(s.yaw),speed=Math.hypot(s.vx,s.vz),back=s.first?0:s.riding?14:5.8
 const pitch=s.pitch+(s.first?0:-.14)
 eye.set(s.x,s.y+(s.first?1.68:s.riding?4.3:1.65),-s.z)
 desired.set(eye.x-cx*back*Math.cos(pitch),eye.y-back*Math.sin(pitch),eye.z+cz*back*Math.cos(pitch))
 desired.y=Math.max(desired.y,ground(desired.x,-desired.z)+.2)
 if(view!==s.first||dt===0)camera.position.copy(desired)
 else camera.position.lerp(desired,1-Math.exp(-dt*(s.first?35:20)))
 view=s.first
 target.set(cx*Math.cos(pitch),Math.sin(pitch),-cz*Math.cos(pitch)).add(camera.position);camera.lookAt(target)
 const under=camera.position.y<0;sky.visible=!under;sky.position.copy(camera.position);scene.background ??= new T.Color(0x276071)
 scene.fog.color.set(under?0x306b78:day>.5?0xbacfd2:0x505a79);scene.fog.density=under?.067:.006
 craft.position.set(s.balloon.x,s.balloon.y,s.balloon.z);craft.rotation.z=.016*Math.sin(t*.7)
 player.root.visible=!s.first&&!s.riding
 player.root.position.set(s.x,s.y,s.z);player.root.rotation.y=s.yaw;walk+=dt*speed*1.9
 player.limbs.forEach(({pivot,sign})=>pivot.rotation.x=Math.sin(walk)*sign*Math.min(.58,speed*.11))
 school.forEach((obj,i)=>{const a=t*.33+i;obj.position.set(pond.x+Math.sin(a)*2.8,-.4-i%3*.18,pond.z+Math.cos(a)*2);obj.rotation.y=Math.atan2(2.8*Math.cos(a),-2*Math.sin(a))})
 reef.forEach((obj,i)=>{obj.visible=under;obj.position.y=-6-i%10+.35*Math.sin(t+i);obj.scale.y=1+.1*Math.sin(t*2+i)})
 birds.forEach((b,i)=>{const a=t*.11+i;b.position.set(18*Math.sin(a),12+i*.65+Math.sin(a),27+12*Math.cos(a));b.rotation.y=a+1.57;b.children.forEach((m,j)=>m.rotation.z=(j?1:-1)*Math.sin(t*4+i)*.44)})
 sail.rotation.z=.035*Math.sin(t*.7)
 renderer.render(scene,camera)
 }
}
