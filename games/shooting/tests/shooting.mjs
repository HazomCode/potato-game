// Run with Node 24 and @napi-rs/canvas. Set MISSING=1 for forced 404s.
import {$} from "./canvas.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import {createAssets,THREE as T,mulberry} from "../js/assets.js?v=patrol-20261219";
import {installEquipment,loadModel} from "../js/equipment.js?v=patrol-20261219";
import {createRenderer} from "../js/renderer.js?v=patrol-20261219";
import {createEngine} from "../js/engine.js?v=patrol-20261219";
import {terrainIndex} from "../js/terrain.js?v=patrol-20261219";

Math.random=mulberry(123);
const C=JSON.parse(fs.readFileSync(new URL("../data/config.json",import.meta.url)));
const A=createAssets(C),W=A.W,text=()=>C.strings.en;
await installEquipment(A,C);
const V=createRenderer(C,A,$,"balanced",text);
const game=createEngine(C,A,V,new Proxy({text},{get:(t,k)=>t[k]||(()=>{})}));
for(const w of C.weapons)await A.ensureWeapon(w.id);
if(!process.env.MISSING){
  for(const id of ["operator","blacksquad",...C.weapons.map(w=>w.model)]){
    const root=await loadModel(id);
    root.traverse(o=>{
      if(!o.isMesh)return;
      const m=o.material;
      if(m.map)assert.equal(m.map.colorSpace,T.SRGBColorSpace);
      for(const t of [m.normalMap,m.metalnessMap,m.roughnessMap])
        if(t)assert.equal(t.colorSpace,T.LinearSRGBColorSpace);
    });
  }
}

// A thin wall between grid centres with a clear opening on its right.
const test=terrainIndex();
const pts=[[.31,0,-1],[.31,2,-1],[.31,2,1],[.31,0,1]].map(p=>new T.Vector3(...p));
test.add(pts[0],pts[1],pts[2]);test.add(pts[2],pts[3],pts[0]);
for(const sign of [-1,1]){
  const p=new T.Vector3(-2*sign,0,0);
  const hit=test.sweep(p,true,sign*2,.38,1.82,0);
  assert.ok(Math.abs(hit.limit-(.31-sign*.38))<1e-6);
  p.z=1.39;assert.equal(test.sweep(p,true,sign*2,.38,1.82,0).face,null);
}
for(const i of [0,1,2,3,4,5,6,7,4]){
  const def=C.maps[i];
  if(def.glb)await A.prepareMap(def);
  game.deploy(i,1);
  game.tick(.016);V.draw(game,.016);
  if(!def.glb)continue;
  assert.equal(W.glbStats.fallback,!!process.env.MISSING);
  if(!W.glbStats.fallback){
    assert.ok(W.radarEdges.length>0);
    let rays=0;
    for(const mesh of W.occluders){
      if(!mesh.name.endsWith("-wall"))continue;
      const {index,attributes:{position}}=mesh.geometry;
      const vec=i=>new T.Vector3().fromBufferAttribute(position,index.getX(i));
      const tri=new T.Triangle(vec(0),vec(1),vec(2));
      const normal=tri.getNormal(new T.Vector3()),center=tri.getMidpoint(new T.Vector3());
      for(const sign of [-1,1]){
        const start=center.clone().addScaledVector(normal,sign*.02);
        assert.ok(game.traceWorld(start,normal.clone().multiplyScalar(-sign),.04));
        rays++;
      }
    }
    assert.ok(rays>0);
    console.log(def.id,rays,"wall rays",W.waypoints.length,"waypoints");
  }
  const {P,input}=game, [ex,ez]=def.extent;
  assert.equal(W.colliders.filter(b=>b.tag==='perimeter').length,4);
  assert.ok(W.waypoints.length>=15);assert.ok(!W.terrain.blocked(P.pos.x,P.pos.z,.38,0,1.82));
  let shots=0;
  for(const o of W.occluders){
     if(!['crate','cap','perimeter'].includes(o.name))continue;
     const b=new T.Box3().setFromObject(o),center=b.getCenter(new T.Vector3());
     for(const [x,z] of [[1,0],[-1,0],[0,1],[0,-1]]){
       const dir=new T.Vector3(x,0,z),d=(x?b.max.x-b.min.x:b.max.z-b.min.z)/2+.02;
       const hit=game.traceWorld(center.clone().addScaledVector(dir,-d),dir,.05);
       assert.ok(hit&&hit.distance<.021,o.name);shots++;
     }
  }
  for(const w of V.WEAPONS)assert.ok(w.group.children.some(c=>c.isGroup||c.isMesh));
  game.spawnEnemy('warden');
  let clips=0,ec=0;
  for(let i=0;i<960;i++){
     if(i%120===0){P.yaw+=1.24;input.keys={KeyW:true,ShiftLeft:true,KeyA:i%240===0};}
     P.hp=10000;
     game.tick(1/60);
     const p=P.pos;
     assert.ok(Math.abs(p.x)<=ex-.379&&Math.abs(p.z)<=ez-.379&&p.y>=-.001);
     if(!P.mantle&&W.terrain.blocked(p.x,p.z,.372,p.y+.03,1.77))clips++;
     for(const e of [...game.enemies,...game.allies])if(!e.dead&&W.terrain.blocked(e.pos.x,e.pos.z,.35,e.pos.y+.01,1.78))ec++;
  }
  assert.equal(shots,64);assert.equal(clips,0);assert.equal(ec,0);
  console.log({shots,clips,ec,barrels:W.barrels.length,covers:W.covers.length,pickups:W.pickups.length});
  const g=W.group;
  let disposed=0;
  g.traverse(o=>{
    if(o.userData.noBatch&&o.isMesh)o.geometry.addEventListener("dispose",()=>disposed++);
  });
  const chunks=W.glbStats.chunks;
  game.clearSession();V.clearMap();
  assert.equal(disposed,chunks);
  assert.ok(!g.parent&&!W.terrain&&!W.groundMesh&&!W.waypoints.length&&!W.colliders.length&&!game.enemies.length);
}
