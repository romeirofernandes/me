import * as T from "three";
import { radius } from "./planet.js";
import { ground } from "./island.js";
import { seededRandom } from "./landscape.js";

// Every clump shares one fan of blades. Each instance only stores its root
// transform and tint. The vertex shader bends the tips in the same gusts as
// the canopy and pushes distant blades into the soil before culling.
export function grassTufts(clock,reach){
  const roll=seededRandom(7923),geometry=new T.BufferGeometry(),p=[],c=[];
  for(let j=0;j<46;j++){
    const a=roll()*Math.PI*2,r=.49*Math.sqrt(roll());
    const cs=Math.cos(a),sn=Math.sin(a),dx=cs*r,dz=sn*r;
    const bend=.041+roll()*.18,w=.006+.012*roll(),h=.45+.57*roll()-.32*r;
    p.push(dx-w*sn,0,dz+w*cs,dx+w*sn,0,dz-w*cs,dx+cs*bend,h,dz+sn*bend);
    const light=.76+roll()*.52;
    c.push(.24,.35,.28,.27,.39,.3,light,light,light*.93);
  }
  geometry.setAttribute("position",new T.Float32BufferAttribute(p,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(c,3));
  geometry.computeVertexNormals();
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.uniforms.breeze=clock;
    shader.uniforms.reach=reach;
    shader.vertexShader="uniform float breeze,reach;\n"+shader.vertexShader
      .replace("#include <beginnormal_vertex>",`
        #include <beginnormal_vertex>
        objectNormal=normalize(vec3(0.,1.,0.)+.27*objectNormal);`)
      .replace("#include <begin_vertex>",`
        #include <begin_vertex>
        // Two of each blade's three vertices are fixed at ground level.
        if(position.y>0.){
          vec3 root=instanceMatrix[3].xyz;
          float gust=sin(dot(root,vec3(.23,.37,.19))+breeze*1.5);
          float wave=sin(dot(root+position,vec3(.55,.0,1.74))+breeze*3.43);
          float distanceToEye=length((modelViewMatrix*vec4(root,1.)).xyz);
          float fade=1.-smoothstep(.59*reach,reach,distanceToEye);
          transformed.y*=fade;
          transformed.xz+=vec2(.088,.063)*fade*position.y*position.y*(gust+.38*wave);
        }`);
    shader.fragmentShader=shader.fragmentShader.replace("#include <normal_fragment_begin>",
      "#include <normal_fragment_begin>\n normal *= faceDirection;");
  };
  const frame=new T.Matrix4(), axis=new T.Matrix4(),offset=new T.Vector3(),tint=new T.Color();
  const angles=new T.Euler(0,0,0,"ZXY");
  return points=>{
    const mesh=new T.InstancedMesh(geometry,m,points.length);
    mesh.receiveShadow=true;
    points.forEach(([x,y,z,h,leaf,phase],i)=>{
      // Align the base with the slope rather than letting the downhill side hover.
      const dx=(ground(x+.32,z)-y)/.32, dz=(ground(x,z+.32)-y)/.32;
      frame.makeRotationFromEuler(angles.set(z/radius,0,-x/radius,"ZXY"));
      offset.set(0,radius+y-.043,0).applyMatrix4(frame);
      axis.makeRotationFromEuler(angles.set(-Math.atan(dz),phase,Math.atan(dx),"ZXY"));
      frame.multiply(axis).scale(new T.Vector3(.93,h,.93)).setPosition(offset);
      mesh.setMatrixAt(i,frame);mesh.setColorAt(i,tint.set(leaf));
    });
    mesh.computeBoundingSphere();
    return mesh;
  };
}
