import * as T from "three";
import {circuit,radius} from "./planet.js";

// A shared chart for land and water. Zip adjacent rings by longitude so
// there are no open seams, including the last strip at the date line.
export function surfaceGrid(steps){
  // Sample parallels at roughly metre spacing, with one vertex at each pole.
  const geo=new T.BufferGeometry(),points=[],indices=[];
  let lastStart=0,lastCount=0;
  for(let j=0;j<=steps;j++){
    const lat=(j/steps-.5)*Math.PI,z=radius*lat;
    const count=Math.max(1,Math.round((steps*2)*Math.cos(lat))),start=points.length/3;
    for(let i=0;i<count;i++)points.push((i/count-.5)*circuit,0,z);
    if(j){
      let a=0,b=0;
      while(a<lastCount||b<count){
        const south=lastStart+a%lastCount,north=start+b%count;
        if((a+1)/lastCount<(b+1)/count){
          if(lastCount>1)indices.push(south,north,lastStart+(a+1)%lastCount);
          a++;
        }else{
          if(count>1)indices.push(south,north,start+(b+1)%count);
          b++;
        }
      }
    }
    lastStart=start;lastCount=count;
  }
  geo.setAttribute("position",new T.Float32BufferAttribute(points,3));geo.setIndex(indices);
  return geo;
}

export function oceanGrid(){
  // Roughly one metre between samples, including near the poles. Radial
  // normals are analytic so the waves meet across the last ring too.
  const geo=surfaceGrid(192),p=geo.attributes.position;
  const normals=new T.BufferAttribute(new Float32Array(p.count*3),3);
  for(let i=0;i<p.count;i++){
    const lon=p.getX(i)/radius,lat=p.getZ(i)/radius;
    const x=Math.cos(lat)*Math.sin(lon),y=Math.cos(lat)*Math.cos(lon),z=Math.sin(lat);
    normals.setXYZ(i,x,y,z);
    p.setXYZ(i,x*radius,y*radius,z*radius);
  }
  geo.setAttribute("normal",normals);
  return geo;
}
