// Validate Pages paths against exact directory entries, even on Windows.
import fs from "node:fs";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {surfaceNames} from "../textures/materials.js";
const base=new URL("../",import.meta.url);
const paths=new Set(fs.readdirSync(base,{recursive:true}).map(p=>p.replaceAll("\\","/")));
function check(path){
  assert.ok(paths.has(path),"Missing or case-mismatched file "+path);
  return fs.readFileSync(new URL(path,base));
}
const config=JSON.parse(check("data/config.json"));
const ids=[...config.maps.map(m=>m.glb),...config.weapons.map(w=>w.model),"operator","blacksquad"].filter(Boolean);
for(const id of ids)check("models/optimized/"+id+".glb.b64");
for(const name of surfaceNames){
  check("textures/example/previews/"+name+".jpg");
  for(const channel of ["basecolor","normal-gl","ao","roughness","metalness","orm"])
    check("textures/materials/"+name+"/"+channel+".png");
}
for(const folder of ["runtime","atlases/shared","atlases/frag","atlases/smoke"])
  for(const channel of ["basecolor","normal-gl","orm"])
    check("textures/"+folder+"/"+channel+".jpg");

let models=0,images=0;
for(const path of paths){
  if(!/\.glb(\.b64)?$/.test(path))continue;
  const bytes=path.endsWith(".b64")?Buffer.from(check(path).toString(),"base64"):check(path);
  assert.equal(bytes.toString("ascii",0,4),"glTF",path);
  assert.equal(bytes.readUInt32LE(4),2,path);
  assert.equal(bytes.readUInt32LE(8),bytes.length,path);
  const size=bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString("utf8",20,20+size));
  for(const item of [...doc.buffers,...doc.images]){
    if(!item.uri||item.uri.startsWith("data:"))continue;
    assert.ok(!/^(?:[a-z]+:|\/)/i.test(item.uri));
    check(fileURLToPath(new URL(item.uri,new URL(path,base))).slice(fileURLToPath(base).length));
  }
  for(const view of doc.bufferViews)
    assert.ok((view.byteOffset||0)+view.byteLength<=doc.buffers[view.buffer].byteLength,path);
  images+=doc.images.length;models++;
}
console.log(models,"GLBs checked,",images,"embedded images");
