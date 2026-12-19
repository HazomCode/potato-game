// Friendly actors share the navigation, visibility and animation rules of the opposition.
export function createSquad({C,P,G,enemies,A,V,THREE,Snd,rand,damp,clamp,nearest,pursue,faceToward,hasLOS,obscured,damageEnemy}){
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
        lastKnown:P.pos.clone(),hp:cfg.health,maxHp:cfg.health,perceiveT:0,fireT:.55,burst:0,
        speedCur:0,routeT:0,phase:i*Math.PI,crouch:0,aim:0,stuckT:0,strafeDir:side,
        stagger:0,muzzleT:0,flashT:0,dead:false,deathT:0,deathRoll:side*.22,deathDir:1};
      V.animateSoldier(a,0,G.time,0,0);
      allies.push(a);
    }
  }
  function wound(a,dmg,source){
    a.hp=Math.max(0,a.hp-dmg);a.flashT=1;a.stagger=.42;
    a.dead=a.hp<=0;a.perceiveT=0;a.lastKnown.copy(source);
    if(a.dead)a.model.flash.visible=false;
  }
  function chest(e){
    return e.pos.clone().setY(e.pos.y+1.34*e.def.scale-e.crouch*.34);
  }
  function update(a,dt){
    if(a.dead){V.animateSoldier(a,dt,G.time,0,0);return;}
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
        if(!obscured(eye,p)&&hasLOS(eye,p)){score=priority;best=e;}
      }
      if(best!==a.target){a.fireT=Math.max(a.fireT,.28);a.burst=0;}
      a.target=best;
      a.marked=hasLOS(V.camera.position,eye);
      // Sample a stable formation slot, pulling it onto the player's level near stairs.
      const near=Math.abs(P.pos.y-a.pos.y)>.6,side=near?.6:2.4,back=near?.6:1.9;
      const dx=side*a.side*Math.cos(P.yaw)+back*Math.sin(P.yaw);
      const dz=-side*a.side*Math.sin(P.yaw)+back*Math.cos(P.yaw);
      a.slot=nearest(P.pos.clone().add(new THREE.Vector3(dx,0,dz)));
      if(Math.abs(a.slot.y-P.pos.y)>1)a.slot=nearest(P.pos);
    }
    const e=a.target?.dead?null:a.target,dist=a.pos.distanceTo(P.pos);
    const follow=dist>(e?cfg.follow*1.6:cfg.follow)||Math.abs(P.pos.y-a.pos.y)>1;
    const move=follow||(!e&&a.slot.distanceTo(a.pos)>1.65)||dist<1.14;
    if(move){
      const yaw=pursue(a,a.slot,dist>10?7.6:dist>5?5.5:3.7,dt);
      if(!e)faceToward(a,yaw,dt,5);
    }else a.speedCur=damp(a.speedCur,0,9,dt);
    if(e){
      a.lastKnown.copy(e.pos);
      const angle=Math.atan2(e.pos.x-a.pos.x,e.pos.z-a.pos.z);
      faceToward(a,angle,dt,5.5);
      if(G.time>C.director.openingGrace&&a.fireT<=0&&Math.cos(a.yaw-angle)>.985&&a.stagger<.3){
        const from=a.model.muzzle.getWorldPosition(new THREE.Vector3()),to=chest(e);
        if(obscured(eye,to)||!hasLOS(eye,to)||!hasLOS(eye,from)||!hasLOS(from,to)){
          a.perceiveT=0;a.fireT=.2;
        }else{
          a.fireT=++a.burst<3?.13:rand(.72,1.4);
          if(a.burst===3)a.burst=0;
          const range=from.distanceTo(to);
          const hit=Math.random()<clamp(cfg.spread*(move?.55:1)*(1.18-range/55),.12,.68);
          if(!hit){to.x+=rand(-1,1);to.y+=rand(.58,1.24);}
          a.muzzleT=.05;a.model.flash.visible=true;
          V.spawnTracer(from,to,0x8dfaff,.009,.08);
          Snd.shot("ar",clamp(3/(dist+6),.06,.47),clamp((a.pos.x-P.pos.x)*.1,-1,1));
          if(hit)damageEnemy(e,cfg.damage,"body",to,null,{ally:a});
        }
      }
    }else faceToward(a,P.yaw+Math.PI-a.side*.34,dt,move?0:2.5);
    V.animateSoldier(a,dt,G.time,e?1:.32,!move&&P.crouch?1:0);
  }
  function tick(dt){for(const a of allies)update(a,dt);}
  return {allies,clear,assemble,tick,wound};
}
