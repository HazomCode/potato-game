// Run with Node 24 and @napi-rs/canvas.
import {$} from "./canvas.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import {createAssets,THREE as T,mulberry} from "../js/assets.js?v=patrol-20261219";
import {installEquipment} from "../js/equipment.js?v=patrol-20261219";
import {createRenderer} from "../js/renderer.js?v=patrol-20261219";
import {createEngine} from "../js/engine.js?v=patrol-20261219";

Math.random=mulberry(123);
const C=JSON.parse(fs.readFileSync(new URL("../data/config.json",import.meta.url)));
const A=createAssets(C),W=A.W,text=()=>C.strings.en;
await installEquipment(A,C);
const V=createRenderer(C,A,$,"balanced",text);
const game=createEngine(C,A,V,new Proxy({text},{get:(t,k)=>t[k]||(()=>{})}));
const {P,input,G,allies,WEAPONS}=game;
const tick=n=>{while(n-->0)game.tick(1/60);};
for(const i of [7,0,1,2,3,4,5,6]){
  const m=C.maps[i];
  if(m.glb)await A.prepareMap(m);
  game.deploy(i,1,false);
  assert.equal(allies.length,0);
  const nav=game.navigation;
  assert.ok(W.shade?.data,"contact shade "+m.id);
  if(m.glb){
    for(const kind of ["floor","wall","roof"]){
      assert.ok(W.occluders.some(o=>o.material.name==="district-"+kind),m.id+" "+kind);
    }
    assert.ok(W.group.children.filter(o=>o.name==="district-sign").length>=3,m.id+" signs");
  }else if(m.id!=="town"){
    const piers=W.colliders.filter(c=>c.tag==="pier");
    assert.equal(piers.length,2);
    for(const c of piers){
      const overlap=W.colliders.find(q=>q!==c&&q.bottom<1.9&&q.maxX>c.minX&&q.minX<c.maxX&&q.maxZ>c.minZ&&q.minZ<c.maxZ);
      assert.ok(!overlap,m.id+" gate overlaps "+overlap?.tag);
    }
  }
  game.clearEnemies();G.spawnQueue=[];P.hp=10000;
  // Leave the wave active while testing the player's controller.
  const guard=game.spawnEnemy("rifleman");
  guard.perceiveT=999;
  let entries=0;
  for(const {x,z,w,d} of W.rooms){
    const center=new T.Vector3(x,0,z);
    let doors=0;
    for(const [dx,dz,len] of [[0,1,d/2],[0,-1,d/2],[1,0,w/2],[-1,0,w/2]]){
      if([-.8,-.25,0,.5,1].every(t=>A.isClear(x+dx*(len+t),z+dz*(len+t),.38)))doors++;
    }
    assert.ok(doors>0&&nav.nearest(center,true).p.distanceTo(center)<1.4,m.id+" entrance");
    entries+=doors;
  }
  if(i===7){
    assert.equal(W.rooms.length,29);
    P.pos.set(0,0,64);P.yaw=-Math.PI/2;input.keys.KeyW=true;tick(335);input.keys.KeyW=false;
    assert.ok(P.pos.x>27,"cross the building, including the exit");
  }
  game.clearEnemies();
  for(const r of W.ramps){
    const dx=r.axis==="x"?r.dir:0,dz=r.axis==="z"?r.dir:0;
    const cx=(r.minX+r.maxX)/2,cz=(r.minZ+r.maxZ)/2,l=(dx?r.maxX-r.minX:r.maxZ-r.minZ)/2;
    const bottom=new T.Vector3(cx-dx*(l+1),0,cz-dz*(l+1));
    const top=new T.Vector3(cx+dx*(l+1.45),r.height,cz+dz*(l+1.45));
    const e=game.spawnEnemy("rifleman");
    e.perceiveT=999;e.pos.copy(bottom);e.waypoint=top;
    assert.ok(nav.route(bottom,top).length>0);
    for(let t=0;t<370&&e.pos.y<r.height-.01;t++)tick(1);
    assert.ok(Math.abs(e.pos.y-r.height)<.08,m.id+" NPC climb "+e.pos.toArray());
    e.waypoint=bottom;e.routeT=0;
    for(let t=0;t<370&&e.pos.y>.08;t++)tick(1);
    assert.ok(e.pos.y<.12,m.id+" NPC descent "+e.pos.toArray());
    P.pos.copy(bottom);P.yaw=Math.atan2(-dx,-dz);P.vel.set(0,0,0);
    P.grounded=true;P.vy=0;input.keys.KeyW=true;tick(Math.round((2*l+2.45)*60/C.movement.walk));input.keys.KeyW=false;
    assert.ok(Math.abs(P.pos.y-r.height)<.08,m.id+" player climb "+P.pos.toArray());
    game.clearEnemies();
  }
  if(m.glb){
    let count=0, climbed=0;
    for(let x=-m.extent[0];x<m.extent[0]&&climbed<3;x+=2)for(let z=-m.extent[1];z<m.extent[1]&&climbed<3;z+=2){
      const cell=nav.nearest(new T.Vector3(x,3,z));
      if(!cell?.linked||cell.p.y<1.1)continue;
      const path=nav.route(P.pos,cell.p);
      const start=path.find(p=>p.y<.15);
      if(!start||start.distanceTo(P.pos)<2||start.distanceTo(cell.p)>9||count>=15)continue;
      const e=game.spawnEnemy("rifleman");
      e.perceiveT=999;e.pos.copy(start);e.waypoint=cell.p;count++;
      for(let t=0;t<480&&e.waypoint===cell.p&&e.pos.y<1.01;t++)tick(1);
      if(e.pos.y>1)climbed++;
      game.clearEnemies();
    }
    assert.ok(climbed>=1,m.id+" GLB climb");
    console.log(m.id,"climbed",climbed,"of",count);
  }
  console.log(m.id,W.rooms.length,"rooms",entries,"entries",W.ramps.length,"stairs");
}
await A.ensureWeapon("psg1");
game.deploy(7,1,true);
assert.equal(allies.length,C.squad.size);
assert.equal(P.hp,C.player.health);
assert.equal(P.armor,C.player.armor);
assert.ok(allies.every(a=>a.pos.distanceTo(P.pos)>1));
game.clearEnemies();G.spawnQueue=[];
const target=game.spawnEnemy("rifleman");
target.pos.set(0,0,64);target.hp=1;target.yaw=0;target.perceiveT=0;
tick(1);
assert.ok(allies.includes(target.opponent),"enemy can engage a teammate");
for(let i=0;i<640&&!target.dead;i++)tick(1);
assert.ok(target.dead,"teammates can eliminate an exposed target");
assert.equal(G.teamKills,1);assert.equal(G.waveKills,1);assert.equal(G.kills,0);
const w=WEAPONS.findIndex(w=>w.id==="psg1");
game.switchWeapon(w);tick(30);P.adsHeld=true;tick(90);
for(const power of [3,6]){
  const actual=Math.tan(C.controls.hipFov*Math.PI/360)/Math.tan(V.camera.fov*Math.PI/360);
  assert.ok(Math.abs(actual-power)<.025,"magnification "+actual);
  assert.equal($("zoomLevel").textContent,power+"×");
  if(power===3){assert.ok(game.changeZoom());tick(70);}
}
WEAPONS[w].mag--;game.startReload();tick(30);
assert.equal(game.changeZoom(),false);
assert.ok(P.ads<.04);
game.clearSession();
assert.equal(allies.length,0);
console.log("squad contact, kill credit, optics and cleanup passed");
