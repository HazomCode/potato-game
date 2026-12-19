// Node 24 + @napi-rs/canvas. Also run with MISSING=1 to exercise offline rigs.
import {$} from "./canvas.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
import {createAssets,THREE as T,mulberry} from "../js/assets.js?v=patrol-20261219";
import {installEquipment} from "../js/equipment.js?v=npc1";
import {createRenderer} from "../js/renderer.js?v=npc1";
import {createEngine} from "../js/engine.js?v=npc1";
import {tickWeapon,recordNpcShot,hitReaction} from "../js/npc-motion.js?v=npc1";

Math.random=mulberry(153);
const C=JSON.parse(fs.readFileSync(new URL("../data/config.json",import.meta.url)));
const A=createAssets(C),text=()=>C.strings.en;
await installEquipment(A,C);
const V=createRenderer(C,A,$,"balanced",text);
const game=createEngine(C,A,V,new Proxy({text},{get:(t,k)=>t[k]||(()=>{})}));
const {P,G}=game;
const dt=1/60,world=o=>o.getWorldPosition(new T.Vector3());
const tick=n=>{while(n-->0)game.tick(dt);};
game.deploy(7,1,false);
game.clearEnemies();G.spawnQueue=[];G.intermission=999;
P.pos.set(0,0,74);P.hp=10000;
for(const type of Object.keys(C.enemies)){
  const e=game.spawnEnemy(type),m=e.model;
  e.pos.set(0,0,64);e.yaw=0;e.prevYaw=0;e.footOrigin.copy(e.pos);
  const pose=(aim,crouch=0,n=60,velocity=new T.Vector3())=>{
    for(let i=0;i<n;i++){
      e.pos.addScaledVector(velocity,dt);
      V.animateSoldier(e,dt,i*dt,aim,crouch);
    }
    m.root.updateMatrixWorld(true);
  };
  assert.ok(m.socket.isBone&&m.gun.parent===m.socket&&m.socket.parent===m.arms[1].hand);
  assert.equal(m.socket.name,"Weapon_R");
  for(const h of m.hit)assert.ok(h.parent.isBone);
  const head=m.hit.find(h=>h.userData.part==="head");
  assert.equal(head.parent.name,"Head");
  assert.ok(m.hit.some(h=>h.parent.name==="Spine"));
  assert.ok(m.hit.some(h=>h.parent.name==="Hips"));
  if(type==="warden"&&!process.env.MISSING)assert.ok(m.skeleton.bones.includes(m.headG));
  pose(0);assert.equal(e.locomotion,"idle");
  e.yaw=.6;pose(0,0,1);
  assert.equal(e.locomotion,"turn");
  e.yaw=0;pose(0);
  const idle=world(m.muzzle).y,stand=world(head).y;
  pose(1);assert.ok(world(m.muzzle).y>idle+.24);
  pose(1,1);assert.ok(world(head).y<stand-.26);
  // Raycast against the actual deformed pose at crouching height.
  const dir=new T.Vector3(0,0,-1);
  const hit=game.traceWorld(world(head).addScaledVector(dir,-1.1),dir,1.6,true);
  assert.equal(hit?.object.userData.part,"head");
  pose(0,0,48,new T.Vector3(0,0,1.6));assert.equal(e.locomotion,"walk");
  pose(1,0,30,new T.Vector3(0,0,4.2));assert.equal(e.locomotion,"run");
  const pre=world(m.muzzle);
  recordNpcShot(e);pose(1,0,1,new T.Vector3(0,0,4.2));
  assert.equal(e.upperAction,"fire");assert.equal(e.locomotion,"run");
  assert.ok(world(m.muzzle).distanceTo(pre)>.02);
  e.recoil=0;
  pose(1,0,40,new T.Vector3(2,0,0));assert.equal(e.locomotion,"strafe");
  let sounds=0;
  const sound={ctx:{currentTime:0},noise(){sounds++;}};
  e.rounds=1;recordNpcShot(e);
  assert.equal(e.rounds,0);
  for(let i=0;i<Math.floor(m.reloadSeconds*.48/dt);i++){
    tickWeapon(e,dt,P,sound);pose(0,0,1);
  }
  assert.equal(e.upperAction,"reload");assert.ok(m.magazine.position.y<-.16);
  while(e.reloadLeft>0){tickWeapon(e,dt,P,sound);pose(0,0,1);}
  assert.equal(e.rounds,m.capacity);assert.equal(sounds,4);
  assert.ok(m.magazine.position.length()<.0001);
  hitReaction(e,"body",e.pos);e.hitAge=.09;pose(0,0,1);
  const bodyPitch=m.torso.rotation.x,neck=m.headG.rotation.x;
  hitReaction(e,"head",e.pos);e.hitAge=.09;pose(0,0,1);
  assert.ok(m.torso.rotation.x>bodyPitch+.08&&m.headG.rotation.x<neck-.2);
  const headshot=type==="warden"||type==="rusher";
  game.damageEnemy(e,10000,headshot?"head":"body",e.pos);
  pose(0,0,65);
  assert.ok(m.body.rotation.x*(headshot?-1:1)>1.5);
  assert.ok(!m.flash.visible&&e.reloadLeft===0&&e.flashT===0);
  game.clearEnemies();
  console.log(type,"socket, layered animation, hit volumes, reload, flinch and death passed");
}

// Exercise the trigger rather than only driving poses by hand.
const guard=game.spawnEnemy("rifleman");
guard.pos.set(0,0,64);guard.yaw=0;guard.perceiveT=0;guard.coverT=999;
guard.def={...guard.def,speed:0};
guard.rounds=1;guard.burstT=0;G.time=10;
const playerRounds=game.WEAPONS[P.weapon].mag;
tick(5);assert.equal(guard.rounds,1,"shot before raising the rifle");
for(let i=0;i<120&&!guard.reloadLeft;i++)tick(1);
assert.ok(guard.reloadLeft>0&&guard.aim>.8);
assert.equal(game.WEAPONS[P.weapon].mag,playerRounds,"NPC fire must not use player ammo");
const hp=P.hp;
tick(Math.floor(guard.model.reloadSeconds/dt)-1);
assert.equal(guard.rounds,0);assert.equal(P.hp,hp);assert.equal(guard.burstLeft,0);
tick(2);assert.equal(guard.rounds,guard.model.capacity);
game.clearSession();V.clearMap();
console.log("Telegraph and full reload ceasefire passed");
