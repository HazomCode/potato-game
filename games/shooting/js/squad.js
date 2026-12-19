import {tickWeapon,recordNpcShot,hitReaction} from "./npc-motion.js?v=npc1";
// Friendly actors share the navigation, visibility and animation rules of the opposition.
export function createSquad({C,P,G,enemies,A,V,THREE,Snd,rand,damp,clamp,nearest,patrol,steerMove,faceToward,hasLOS,damageEnemy}){
  const cfg=C.squad,allies=[];
  function clear(){
    for(const a of allies)A.release(a.model.root);
    allies.length=0;
  }
  function assemble(){
    clear();
    if(!G.squad)return;
    for(let i=0;i<cfg.size;i++){
      const side=i%2?1:-1;
      let spawn;
      for(let j=0;j<12;j++){
        const angle=P.yaw-side*(1.05+j*.49);
        const p=nearest(P.pos.clone().add(new THREE.Vector3(-2.8*Math.sin(angle),0,-2.8*Math.cos(angle))));
        if(p.distanceTo(P.pos)<1.2||allies.some(a=>a.pos.distanceTo(p)<1.6))continue;
        spawn=p;
        if(hasLOS(P.pos.clone().setY(P.pos.y+1.4),p.clone().setY(p.y+1.4)))break;
      }
      const model=A.buildSoldier("rifleman"),pos=model.root.position;
      model.mats[0]?.color?.setHex(0x63cbff);
      pos.copy(spawn||nearest(P.pos));
      V.scene.add(model.root);
      const a={model,pos,side,friend:true,def:C.enemies.rifleman,yaw:P.yaw+Math.PI,
        state:"patrol",waypoint:null,lastKnown:pos.clone(),hp:cfg.health,maxHp:cfg.health,perceiveT:0,fireT:.55,burst:0,
        speedCur:0,routeT:0,phase:i*Math.PI,crouch:0,aim:0,stuckT:0,strafeDir:side,
        stagger:0,muzzleT:0,flashT:0,dead:false,deathT:0,deathRoll:side*.22,deathDir:1};
      V.animateSoldier(a,0,G.time,0,0);
      allies.push(a);
    }
  }
  function wound(a,dmg){
    if(a.dead)return;
    a.hp=Math.max(0,a.hp-dmg);a.flashT=1;a.stagger=.42;
    hitReaction(a,"body",a.pos);
    a.dead=a.hp<=0;a.perceiveT=0;
    if(a.dead){a.model.flash.visible=false;a.target=null;a.marked=false;}
  }
  function chest(e){
    return e.pos.clone().setY(e.pos.y+1.34*e.def.scale-e.crouch*.34);
  }
  function update(a,dt){
    if(a.dead){
      if(a.deathT<4.6)V.animateSoldier(a,dt,G.time,0,0);
      else a.model.root.visible=false;
      return;
    }
    tickWeapon(a,dt,P,Snd);
    a.stagger=Math.max(0,a.stagger-3*dt);
    a.flashT=Math.max(0,a.flashT-6*dt);
    a.fireT-=dt;a.muzzleT-=dt;a.perceiveT-=dt;
    a.model.flash.visible=a.muzzleT>0;
    const eye=a.pos.clone().setY(a.pos.y+1.59-a.crouch*.34);
    if(a.perceiveT<=0){
      a.perceiveT=rand(.18,.29);
      let best=null,score=Infinity;
      for(const e of enemies){
        if(e.dead)continue;
        const d=e.pos.distanceTo(a.pos);
        const priority=d-(e===a.target?4:0)-(e.see?3:0);
        if(d>Math.min(cfg.range,A.W.def.sight)||priority>=score)continue;
        const p=chest(e);
        if(patrol.visible(a,eye,p,cfg.range)){score=priority;best=e;}
      }
      if(best!==a.target){a.fireT=Math.max(a.fireT,.28);a.burst=0;}
      if(a.target&&!best)patrol.reset(a);
      a.target=best;
      a.marked=hasLOS(V.camera.position,eye);
    }
    if(a.target?.dead){a.target=null;patrol.reset(a);a.perceiveT=0;}
    const e=a.target;
    if(!e){
      patrol.roam(a,allies,cfg.patrolSpeed,dt);
      V.animateSoldier(a,dt,G.time,.25,0);
      return;
    }
    a.state="combat";
    const range=a.pos.distanceTo(e.pos),move=range>19||range<5;
    if(move){
      const dx=e.pos.x-a.pos.x,dz=e.pos.z-a.pos.z,dir=range>19?1:-1;
      steerMove(a,dx*dir-dz*.24*a.side,dz*dir+dx*.24*a.side,range>19?3.45:1.85,dt);
    }else a.speedCur=damp(a.speedCur,0,9,dt);
    const dist=a.pos.distanceTo(P.pos);
    a.lastKnown.copy(e.pos);
    const angle=Math.atan2(e.pos.x-a.pos.x,e.pos.z-a.pos.z);
    faceToward(a,angle,dt,5.5);
    V.animateSoldier(a,dt,G.time,1,!move&&a.hp<cfg.health*.4?.65:0);
    if(!a.reloadLeft&&a.rounds>0&&a.aim>=.8&&G.time>C.director.openingGrace&&a.fireT<=0&&Math.cos(a.yaw-angle)>.985&&a.stagger<.3){
      const from=a.model.muzzle.getWorldPosition(new THREE.Vector3()),to=chest(e);
      if(!patrol.visible(a,eye,to,Math.min(cfg.range,A.W.def.sight))||!hasLOS(eye,from)||!hasLOS(from,to)){
        a.perceiveT=0;a.fireT=.2;
      }else{
        a.fireT=++a.burst<3?.13:rand(.72,1.4);
        if(a.burst===3)a.burst=0;
        const shotRange=from.distanceTo(to);
        const hit=Math.random()<clamp(cfg.spread*(move?.55:1)*(1.18-shotRange/55),.12,.68);
        if(!hit){to.x+=rand(-1,1);to.y+=rand(.58,1.24);}
        recordNpcShot(a);
        a.muzzleT=.05;a.model.flash.visible=true;
        a.model.flash.scale.setScalar(.48);
        V.spawnTracer(from,to,0x8dfaff,.009,.08);
        Snd.shot("ak",clamp(3/(dist+6),.06,.47),clamp((a.pos.x-P.pos.x)*.1,-1,1));
        if(hit)damageEnemy(e,cfg.damage,"body",to,null,{ally:a});
      }
    }
  }
  function tick(dt){for(const a of allies)update(a,dt);}
  return {allies,clear,assemble,tick,wound};
}
