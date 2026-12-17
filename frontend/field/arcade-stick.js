// Pin UI's pixel arcade joystick, drawn on a small canvas so its shaft can
// pivot with the analogue input while the cabinet stays fixed.
export function arcadeStick(base){
  const c=document.createElement("canvas");c.width=c.height=40;
  c.setAttribute("aria-hidden","true");base.replaceChildren(c);
  const g=c.getContext("2d");
  function oval(x,y,rx,ry,color){
    g.fillStyle=color;
    for(let row=-ry;row<=ry;row++){
      const w=Math.round(rx*Math.sqrt(1-(row/ry)**2));
      g.fillRect(Math.round(x)-w,Math.round(y)+row,2*w+1,1);
    }
  }
  let lastX, lastY;
  return (dx,dy)=>{
    const x=20+Math.round(dx*9),y=14+Math.round(dy*7);
    if (x === lastX && y === lastY) return;
    lastX = x;
    lastY = y;
    g.clearRect(0,0,40,40);
    oval(20,32,16,6,"#171821");oval(20,30,16,6,"#696971");
    oval(20,29,15,5,"#efefed");oval(20,29,5,2,"#96979b");
    for(let i=0;i<=16;i++){
      const f=i/16,px=Math.round(20+(x-20)*f),py=Math.round(29+(y-29)*f);
      g.fillStyle="#26242e";g.fillRect(px-3,py-1,7,3);
      g.fillStyle="#dbdbde";g.fillRect(px-1,py-1,3,3);
    }
    oval(x,y,9,10,"#281821");oval(x,y-1,8,9,"#890f24");
    oval(x-1,y-2,7,7,"#d5293d");oval(x-2,y-4,5,5,"#f85460");oval(x-3,y-5,2,2,"#ffe2dc");
  };
}
