import test from "node:test";
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { PNG } from "pngjs";
import { chartTerrain } from "./chart-terrain.mjs";
import { circuit } from "./planet.js";
import { ground } from "./island.js";
import { winterGround } from "./places.js";

test("only Jumanji gets a terrain image, with the original chart coordinates and palette",()=>{
  const plugin=chartTerrain();
  assert.equal(plugin.transformIndexHtml("",{filename:"/index.html"}),undefined);
  const [image]=plugin.transformIndexHtml("",{filename:"/jumanji/index.html"});
  assert.equal(image.attrs.id,"chart-terrain");
  const {width,height,data}=PNG.sync.read(Buffer.from(image.attrs.src.split(",")[1],"base64"));
  assert.deepEqual([width,height],[720,360]);
  for(let j=0;j<height;j+=11){
    for(let i=0;i<width;i+=13){
      const x=(i/width-.5)*circuit,z=(.5-j/height)*circuit/2;
      const y=ground(x,z);
      const expected=y<0?[47,84,95]:winterGround(x,z)?[208,225,219]:y<1?[194,176,130]:[114+y*2,143+y,105];
      const offset=4*(j*width+i);
      assert.deepEqual([...data.subarray(offset,offset+4)],[...new Uint8ClampedArray(expected),255]);
    }
  }
});
