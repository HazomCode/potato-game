// Run with Node 24 and @napi-rs/canvas from games/shooting.
import {$} from "./canvas.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createAssets,THREE as T,mulberry} from "../js/assets.js?v=patrol-20261219";
import {createRenderer} from "../js/renderer.js?v=coast1";
import {createEngine} from "../js/engine.js?v=npc1";
import {installEquipment} from "../js/equipment.js?v=npc1";
import {loadCoast} from "../js/coast.js?v=coast1";

Math.random=mulberry(123);
const C=JSON.parse(fs.readFileSync(new URL("../data/config.json",import.meta.url)));
const A=createAssets(C),W=A.W,text=()=>C.strings.en;
await installEquipment(A,C);
const V=createRenderer(C,A,$,"high",text);
const game=createEngine(C,A,V,new Proxy({text},{get:(t,k)=>t[k]||(()=>{})}));
const town=C.maps.findIndex(m=>m.id==="town");
const def=C.maps[town];
assert.deepEqual(def.spawn,[0,74,0]);
assert.deepEqual([def.sky.top,def.sky.mid,def.sky.low],[0x28335f,0xb0627f,0xf6a15d]);
assert.equal(def.sun[0],0xffd1a1);
assert.deepEqual(def.hemi.slice(0,2),[0x6d8cc9,0x403846]);

function checkLayout(){
  W.group.updateMatrixWorld(true);
  const {colliders,ramps,roads,waypoints,covers,patrolPoints,rooms}=W;
  const occluders=W.occluders.map(o=>[o.matrixWorld.elements,o.geometry.parameters]);
  const data=JSON.stringify({colliders,ramps,roads,waypoints,covers,patrolPoints,rooms,occluders});
  // Baseline from the unmodified Old Town layout at 4ac4a31.
  assert.equal(createHash("sha256").update(data).digest("hex"),
    "3988b0380f720208660f397a6a2f84cefd68c343621a46f00083ba6fca66ff4f");
}

const request=globalThis.fetch;
globalThis.fetch=(url,...args)=>String(url).includes("textures/coast/")?
  Promise.resolve(new Response("",{status:404})):request(url,...args);
try{await loadCoast(W);}finally{globalThis.fetch=request;}
game.deploy(town,1,false);checkLayout();
game.clearSession();V.clearMap();

await loadCoast(W);
game.deploy(town,1,false);checkLayout();
assert.equal(V.renderer.toneMapping,T.ACESFilmicToneMapping);
const textures=new Map();
let leaves=0,shields=0,tris=0;
W.group.traverseVisible(o=>{
  if(!o.isMesh||!o.material.visible)return;
  const m=o.material,t=m.map;
  tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);
  if(o.name==="Fronds"){leaves++;assert.ok(m.alphaTest>.3);}
  if(o.name==="Jersey")shields++;
  if(!t?.name.startsWith("coast/"))return;
  if(t.name==="coast/asphalt")assert.ok(m.roughness>=.35&&m.roughness<=.55);
  assert.equal(t.image.width,512);assert.equal(t.image.height,512);
  assert.equal(t.colorSpace,T.SRGBColorSpace);
  assert.equal(t.magFilter,T.LinearFilter);
  assert.equal(t.minFilter,T.LinearMipmapLinearFilter);
  assert.ok(t.generateMipmaps&&t.anisotropy>=4);
  if(textures.has(t.name))assert.equal(textures.get(t.name),t);
  textures.set(t.name,t);
});
assert.equal(textures.size,8);assert.equal(leaves,16);assert.equal(shields,11);
assert.ok(tris<130000,"Old Town triangle budget");
assert.ok(W.group.getObjectByName("Coastal coupe"));
game.tick(1/60);V.draw(game,1/60);
let freed=0;
for(const tex of textures.values())tex.addEventListener("dispose",()=>freed++);
game.clearSession();V.clearMap();
assert.equal(freed,8);assert.equal(W.sunset,null);
game.deploy(0,1,false);
assert.ok(!W.sunset);
assert.equal(V.sun.color.getHex(),C.maps[0].sun[0]);
game.clearSession();V.clearMap();
console.log("Town layout unchanged. Eight filtered tiles, fallback, lighting, cleanup and",tris,"triangles passed.");
