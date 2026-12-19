// Run with Node 24 and @napi-rs/canvas.
import {$} from "./canvas.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import {createAssets,mulberry} from "../js/assets.js?v=patrol-20261219";
import {installEquipment} from "../js/equipment.js?v=patrol-20261219";
import {createRenderer} from "../js/renderer.js?v=patrol-20261219";
import {createEngine} from "../js/engine.js?v=patrol-20261219";

Math.random=mulberry(123);
const C=JSON.parse(fs.readFileSync(new URL("../data/config.json",import.meta.url)));
const A=createAssets(C),W=A.W,text=()=>C.strings.en;
await installEquipment(A,C);
const V=createRenderer(C,A,$,"balanced",text);
const game=createEngine(C,A,V,new Proxy({text},{get:(t,k)=>t[k]||(()=>{})}));
const {P,G,allies}=game;
const tick=n=>{while(n-->0)game.tick(1/60);};

function start(squad){
  game.deploy(7,1,squad);
  game.clearEnemies();G.spawnQueue=[];G.intermission=999;
}
start(true);
assert.equal(allies.length,2);
const origins=allies.map(a=>a.pos.clone());
tick(1);
assert.ok(allies[0].waypoint.distanceTo(allies[1].waypoint)>5);
tick(420);
for(const [i,a] of allies.entries()){
  assert.equal(a.state,"patrol");assert.equal(a.hp,C.squad.health);
  assert.ok(a.pos.distanceTo(origins[i])>6,"friendly independently patrols the level");
  assert.ok(a.pos.distanceTo(P.pos)>6,"friendly does not tether to player");
}
console.log("Split patrols, independent from player");

start(false);
const e=game.spawnEnemy("rifleman");
const look=yaw=>{e.yaw=yaw;e.perceiveT=0;tick(1);};
e.pos.set(0,0,64);P.pos.set(0,0,74);G.time=20;
look(Math.PI);
assert.equal(e.state,"patrol");assert.ok(!e.opponent);
game.damageEnemy(e,1,"body",e.pos.clone(),null);
look(Math.PI);
assert.equal(e.state,"patrol","damage does not reveal an unseen opponent");
look(0);
assert.ok(e.opponent===P);assert.equal(e.state,"combat");
// Move into the east building, across a solid wall, still in the view cone.
P.pos.set(16,0,54);
look(Math.atan2(16,-10));
assert.equal(e.state,"patrol","solid wall breaks contact");
assert.ok(!e.opponent&&!e.see&&!e.burstLeft);
assert.ok(e.waypoint&&e.lastKnown.equals(e.waypoint));
const hp=P.hp;
for(let i=0;i<810;i++){
  e.pos.set(0,0,64);e.yaw=Math.atan2(16,-10);
  tick(1);assert.equal(e.state,"patrol");
}
assert.equal(P.hp,hp);
console.log("No rear acquisition, no damage tracking, visual contact, no through-wall chase");

start(true);
const shooter=game.spawnEnemy("rifleman");
shooter.pos.set(0,0,64);shooter.yaw=0;shooter.perceiveT=0;G.time=5;
P.pos.set(16,0,54);
const [front,reserve]=allies;
front.pos.set(0,0,71);reserve.pos.set(2,0,73);
reserve.hp=29;
// Hold the firing lane open while real enemy rounds resolve.
for(const a of allies){a.perceiveT=999;a.target=shooter;a.fireT=999;}
shooter.def={...shooter.def,speed:0};
let hurt=false;
for(let i=0;i<1800&&!front.dead;i++){
  tick(1);
  if(front.hp>0&&front.hp<front.maxHp)hurt=true;
}
assert.ok(hurt,"friendly loses health on enemy hit");
assert.ok(front.dead&&front.hp===0,"friendly dies");
game.clearEnemies();G.intermission=.02;tick(2);
assert.equal(G.wave,2);
assert.ok(allies[0]===front&&front.dead&&front.hp===0,"no revive between waves");
assert.equal(allies[1].hp,29,"no silent squad heal");
game.clearEnemies();G.spawnQueue=[];G.intermission=999;tick(300);
assert.equal(front.model.root.visible,false);
start(true);assert.ok(allies.every(a=>!a.dead&&a.hp===C.squad.health));
game.clearSession();assert.equal(allies.length,0);
console.log("Friendly damage, death, persistence, redeploy and cleanup");
