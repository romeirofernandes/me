// Draw the meadow atlas at native resolution so individual petals and blades survive mipmapping.
export function meadowAtlas() {
  const canvas=document.createElement("canvas"), size=128;
  canvas.width=8*size;canvas.height=size;
  const g=canvas.getContext("2d");
  function oval(x,y,rx,ry,angle,ink) {
    g.fillStyle=ink;g.beginPath();g.ellipse(x,y,rx,ry,angle,0,2*Math.PI);g.fill();
  }
  for(let kind=0;kind<8;kind++){
    g.save();g.translate(kind*size,0);g.beginPath();g.rect(0,0,size,size);g.clip();
    if(kind<4){
      const colors=["#fff4d8","#f4cb57","#a2a3d5","#efb9a8"];
      for(let stalk=0;stalk<(kind===2?3:4);stalk++){
        const x=20+stalk*26, y=17+((stalk*23+kind*9)%47);
        g.strokeStyle="#617346";g.lineWidth=2.6;g.beginPath();g.moveTo(62+(x-60)*.34,128);
        g.quadraticCurveTo(49+(x-60)*.75,81,x,y);g.stroke();
        for(let j=0;j<3;j++){
          const f=.28+.17*j, side=j%2?1:-1;
          oval(x+(62-x)*f*.61+side*3.7,y+(126-y)*f,6.4,2.1,side*-.67,"#859752");
        }
        if(kind===2){
          for(let j=0;j<8;j++)oval(x+(j%2?2.4:-2.4)*(1+j*.06),y+j*2.8,2.8+j*.17,3.4,j*.3,colors[kind]);
        }else{
          const petals=[10,5,0,5][kind], radius=kind===0?5:4;
          for(let j=0;j<petals;j++){
            const a=j*2*Math.PI/petals+stalk;
            oval(x+radius*Math.cos(a),y+radius*Math.sin(a),kind===0?4.6:4.1,kind===0?1.7:3.1,a,colors[kind]);
          }
          oval(x,y,2.7,2.2,0,kind===1?"#b57e33":"#d5a65a");
        }
      }
    }else{
      const inks=[["#6e854e","#839a5e","#a5ad6b"],["#8b9456","#a4a96f","#c1b77a"],
        ["#607d53","#708c5d","#91a469"],["#76834f","#96a16d","#b0aa72"]][kind-4];
      for(let k=0;k<19;k++){
        const base=30+(k*17)%67,tip=base+Math.sin(k*4.7+kind)*(kind===6?14:26);
        const y=22+(k*23+kind*15)%73;
        g.fillStyle=inks[k%3];g.beginPath();g.moveTo(base-2.5,128);
        g.quadraticCurveTo(base-2,89,tip,y);g.quadraticCurveTo(base+3.4,96,base+2.6,128);g.fill();
        if(kind===5 && k%4===0)
          for(let j=0;j<5;j++)oval(tip+(j%2?2:-2),y+j*2.9,2.9,1.5,j%2?.7:-.7,"#c1b387");
      }
    }
    g.restore();
  }
  return canvas;
}
