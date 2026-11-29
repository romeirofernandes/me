// Positions on the map are longitude and latitude measured in equatorial metres.
export const radius=58, circuit=2*Math.PI*radius;
export const wrap=x=>x-circuit*Math.floor((x+circuit/2)/circuit);
export function travel(body,east,north){
 const length=Math.hypot(east,north);if(!length)return 0;
 const lat=body.z/radius, course=Math.atan2(east,north), arc=length/(radius+Math.max(-20,body.y||0));
 const sl=Math.sin(lat),cl=Math.cos(lat),sa=Math.sin(arc),ca=Math.cos(arc);
 const next=Math.asin(Math.max(-1,Math.min(1,sl*ca+cl*sa*Math.cos(course))));
 body.x=wrap(body.x+radius*Math.atan2(Math.sin(course)*sa*cl,ca-sl*Math.sin(next)));
 body.z=next*radius;
 return Math.atan2(Math.sin(course)*cl,Math.cos(course)*cl*ca-sl*sa)-course;
}
