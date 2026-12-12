import * as T from "three";

// Tiny repeatable brush strokes fill the ground between the 3D plants.
// Both maps are linear detail multipliers with a neutral value of one half.
function cover(grass){
  const tile=document.createElement("canvas");
  tile.width=tile.height=512;
  const ctx=tile.getContext("2d");
  ctx.fillStyle="#808080";
  ctx.fillRect(0,0,512,512);
  let seed=61931;
  const roll=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const palette=grass?["#506442","#9da976","#426150","#a9a86d","#778868"]:
    ["#554e45","#b3a495","#8e8579","#706b6a","#b5b5a7"];
  for(let j=0;j<(grass?7100:3250);j++){
    const x=roll()*512,y=roll()*512, rotation=roll()*Math.PI*2;
    const size=1+(grass?10:5)*roll()**2;
    ctx.globalAlpha=.25+roll()*.64;
    const paint=palette[j%palette.length];
    for(const px of x<13?[x,x+512]:x>499?[x,x-512]:[x]){
      for(const py of y<13?[y,y+512]:y>499?[y,y-512]:[y]){
        ctx.setTransform(Math.cos(rotation),Math.sin(rotation),-Math.sin(rotation),Math.cos(rotation),px,py);
        ctx.beginPath();
        if(grass){
          ctx.moveTo(-.95,0);
          ctx.quadraticCurveTo(0,-.72*size,2,-size);
          ctx.quadraticCurveTo(.53,-.54*size,1,0);
        }else{
          ctx.ellipse(0,0,size,size*.61,0,0,Math.PI*2);
          if(size>4){
            ctx.strokeStyle="#574c43";ctx.lineWidth=1.25;ctx.stroke();
          }
        }
        ctx.fillStyle=paint;ctx.fill();
      }
    }
  }
  const texture=new T.CanvasTexture(tile);
  texture.wrapT=texture.wrapS=T.RepeatWrapping;
  texture.anisotropy=4;
  return texture;
}

export function groundDetail(clock){
  if(typeof document==="undefined")return {};
  return {turf:{value:cover(true)},soil:{value:cover(false)},weather:clock};
}

export const terrainDetail=`
  vec3 localUp=normalize(q);
  vec2 uv=vec2(atan(localUp.x,localUp.y)*15.2788745,asin(clamp(localUp.z,-1.,1.))*15.28);
  vec3 lawn=texture2D(turf,uv).rgb-.5;
  vec3 earth=texture2D(soil,uv*.875).rgb-.5;
  float icy=smoothstep(.34,.72,diffuseColor.b);
  float grassland=meadow*(1.-icy)*smoothstep(58.,59.,length(q));
  float fine=1.-smoothstep(.035,.145,footprint);
  diffuseColor.rgb*=1.+fine*mix(earth*1.02,lawn*1.37,grassland)*(1.-icy);
  diffuseColor.rgb*=1.+(.32-.16*icy)*lo+(.42-.25*icy)*mid+.28*grit;
  diffuseColor.rgb*=1.+grassland*patchiness*vec3(.74,.56,.28);
  // Wind scours soft blue hollows and sunlit white ridges into the ice caps.
  float drift=sin(q.x*2.6+q.y*.94+lo*2.+mid*.7);
  float ice=smoothstep(.16,.55,patchiness+.31*drift);
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.84,.945,1.015),vec3(1.13,1.09,1.045),ice),icy);
  diffuseColor.rgb+=icy*smoothstep(.34,.47,grit)*.31;
  // The last run-up leaves a broken, darker strip of damp sand.
  float edge=length(q)-58.+.162*lo+.079*mid;
  float damp=smoothstep(-.9,-.19,edge)*(1.-smoothstep(.045,.294,edge))*(1.-icy);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.617,.69,.724),damp);
  // Refracted bands of sunlight intersect on the seabed.
  float wet=1.-smoothstep(57.25,58.,length(q));
  if(wet>.01){
    vec3 ripple=q+vec3(.15,-.17,.21)*sin(q.yzx*1.74+weather*.56)+lo*.39+patchiness*.91;
    vec3 wave=vec3(dot(ripple,vec3(3.32,1.05,1.94)),dot(ripple,vec3(-2.27,2.81,1.03)),dot(ripple,vec3(.64,-2.13,3.9)));
    vec3 light=cos(wave+weather*vec3(.88,-.63,.49)+.82*sin(wave.yzx*.72+weather*.53));
    float band=light.x+.68*light.y+.52*light.z+mid*.29;
    float lace=1.-smoothstep(.0,.18+footprint*1.6,abs(band));
    float rays=smoothstep(.05,.69,.32-lo+.44*light.y);
    float sand=sin(7.9*q.x+3.1*q.z+lo*2.4+4.9*patchiness);
    diffuseColor.rgb*=1.+(.063*sand+.24*lo)*wet*fine;
    diffuseColor.rgb+=vec3(.20,.38,.27)*lace*wet*(.24+.88*rays)*smoothstep(37.,54.,length(q))*(1.-smoothstep(.044,.24,footprint));
  }
`;

// Rock faces share a seam-free mineral pattern in planet coordinates.
export function rockMaterial(){
  const material=new T.MeshLambertMaterial({flatShading:true,vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 stone;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\nstone=position;");
    shader.fragmentShader=`varying vec3 stone;
      float mineral(vec3 v){
        v=fract(v*.1031);
        v+=dot(v,v.zyx+31.67);
        return fract((v.x+v.z)*v.y);
      }
      float sediment(vec3 v){
        vec3 p=floor(v),f=fract(v);
        f=f*f*(3.-2.*f);
        vec2 s=vec2(0.,1.);
        return mix(mix(mix(mineral(p),mineral(p+s.yxx),f.x),
                       mix(mineral(p+s.xyx),mineral(p+s.yyx),f.x),f.y),
                   mix(mix(mineral(p+s.xxy),mineral(p+s.yxy),f.x),
                       mix(mineral(p+s.xyy),mineral(p+1.),f.x),f.y),f.z);
      }
    `+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      float detail=1.-smoothstep(.015,.11,length(fwidth(stone)));
      float grain=sediment(stone*39.)-.5;
      float cracks=sediment(stone*4.1+grain*.25);
      float vein=abs(fract(length(stone)*3.7+dot(stone,vec3(.66,.9,.28))+.31*cracks)-.5);
      diffuseColor.rgb*=1.+(cracks-.5)*.56+grain*.58*detail;
      diffuseColor.rgb+=vec3(.125,.108,.08)*(1.-smoothstep(.0,.04,vein))*detail;
      float moss=smoothstep(.51,.75,sediment(stone*1.7)+.32*cracks+.31*grain*detail);
      float damp=1.-smoothstep(57.9,58.48,length(stone));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.205,.074),moss*.58*(1.-damp));
      diffuseColor.rgb*=1.-damp*.29;`);
  };
  return material;
}
