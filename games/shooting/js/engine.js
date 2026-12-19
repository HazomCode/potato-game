// Fixed-step FPS simulation. Distances in metres, angles in radians, time in seconds.
import {THREE,clamp,lerp,damp,rand,randi,pick,mulberry,TAU,angDiff} from "./assets.js?v=v2-20261219";
import {Snd} from "./audio.js?v=v2-20261219";

export function createEngine(C,A,V,ui){
  const {movement:PM,ai:AI,combat:B,player:stats,scoring:score,difficulties:DIFFS,enemies:ENEMY_TYPES}=C;
  const {W,isClear,pickup,scorchPatch,release,buildSoldier,colliderCandidates,colliderRect}=A;
  const {camera,scene,sun,sunDir,WEAPONS,burst,sparks,dustP,spawnGlow,flashLight,DUST_TONE,
    spawnTracer,spawnDecal,impactFX,ejectShell}=V;
  const {text,toast,banner,killfeed,showHitmark,refreshWeaponHUD,updateScoreHUD,endGame}=ui;
  const REDUCED=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const enemies=[],pendingBooms=[];
  const G = { state:"menu", map:0, diff:C.simulation.defaultDifficulty, wave:0, totalWaves:C.waves.length, score:0, kills:0,
    headshots:0, shots:0, hits:0, time:0, spawnQueue:[], spawnTimer:0, intermission:0,
    endless:false, waveKills:0, waveSize:0, shake:0, hitmarkT:0, toastT:0,
    bannerT:0, dmgDirT:0, dmgFlash:0, started:false };
  const P = { pos:new THREE.Vector3(0,0,47), vel:new THREE.Vector3(), vy:0,
    yaw:0, pitch:0, hp:stats.health, armor:stats.armor, grounded:true, crouch:false, crouchT:0, sprinting:false,
    ads:0, adsHeld:false, weapon:0, fireTimer:0, reloadTimer:0, reloadTotal:0, switchTimer:0,
    pendingWeapon:-1, kickZ:0, kickR:0, bobPhase:0, bobAmp:0,
    swayX:0, swayY:0, landDip:0, lastDamage:-9, stepAcc:0, spreadBloom:0, dead:false,
    meleeT:0, eye:1.68 };
  const input = { keys:{}, fire:false, firePressed:false, stickX:0, stickY:0, touchSprint:false };
  const raycaster = new THREE.Raycaster();
  const _v1=new THREE.Vector3(), _v2=new THREE.Vector3(), _v3=new THREE.Vector3(),
        _v4=new THREE.Vector3(), _v5=new THREE.Vector3();
  function playerChest(out){ return out.set(P.pos.x,P.pos.y+P.eye-.32,P.pos.z); }
  function addShake(n){ if(!REDUCED) G.shake=Math.min(1.4,G.shake+n); }
  /* ------------------------------ collision ------------------------------ */
  function rampHeightAt(r,x,z){
    const t = r.axis==="z"
      ? (r.dir>0 ? (z-r.minZ)/(r.maxZ-r.minZ) : (r.maxZ-z)/(r.maxZ-r.minZ))
      : (r.dir>0 ? (x-r.minX)/(r.maxX-r.minX) : (r.maxX-x)/(r.maxX-r.minX));
    return r.base + clamp(t,0,1)*r.height;
  }

  function collidesAt(x,z,rad,feet,height,step){
    if(W.terrain?.blocked(x,z,rad,feet+step,height-step))return true;
    for(const c of colliderCandidates(x,z,rad+1)){
      if(x+rad<=c.minX||x-rad>=c.maxX||z+rad<=c.minZ||z-rad>=c.maxZ) continue;
      if(feet+step < c.top-.01 && feet+height > c.bottom+.06) return true;
    }
    for(const r of W.ramps){
      if(x+rad*.6<=r.minX||x-rad*.6>=r.maxX||z+rad*.6<=r.minZ||z-rad*.6>=r.maxZ) continue;
      const h=rampHeightAt(r,clamp(x,r.minX,r.maxX),clamp(z,r.minZ,r.maxZ));
      if(feet+step+.32 < h && feet < h) return true;
    }
    return false;
  }
  /* Axis-separated AABB movement: sliding along walls falls out for free. */
  function moveCollide(pos,dx,dz,rad,height,step){
    if(W.terrain)return slideMove(pos,dx,dz,rad,height,step);
    if(dx && !collidesAt(pos.x+dx,pos.z,rad,pos.y,height,step)) pos.x+=dx;
    if(dz && !collidesAt(pos.x,pos.z+dz,rad,pos.y,height,step)) pos.z+=dz;
    pos.x=clamp(pos.x,-W.bounds,W.bounds);
    pos.z=clamp(pos.z,-W.bounds,W.bounds);
  }
  // Axis sweeps clip the displacement to the first solid face. The tangent
  // component survives, so players can skim walls without gaining speed.
  const SLIDE={nx:0,nz:0,top:0};
  function overlap(x,z,b,r){
    return x+r>b.minX && x-r<b.maxX && z+r>b.minZ && z-r<b.maxZ;
  }

  function headroomAt(x,z,y,h,r){
    return !W.terrain?.blocked(x,z,r,y,h)&&!colliderCandidates(x,z,r+1).some(b=>!b.dead&&b.top>y+.001&&b.bottom<y+h-.001&&overlap(x,z,b,r));
  }

  function ceilingAt(x,z,y,h,r){
    let next=W.terrain?.ceiling(x,z,r,y+h-.01)??Infinity;
    for(const b of colliderCandidates(x,z,r+1)) if(!b.dead&&b.bottom>=y+h-.01&&b.bottom<next&&overlap(x,z,b,r)) next=b.bottom;
    return next;
  }

  function supportHeight(x,z,r,y,step){
    let floor=W.terrain?.floor(x,z,r-.001,y+step+.001)??0;
    for(const b of colliderCandidates(x,z,r+1))
      if(!b.dead&&b.top>floor&&b.top<=y+step+.001&&overlap(x,z,b,r-.001)) floor=b.top;
    for(const b of W.ramps){
      if(!overlap(x,z,b,.07)) continue;
      const rise=rampHeightAt(b,x,z);
      if(rise<=y+step+.15) floor=Math.max(floor,rise);
    }
    return floor;
  }

  function groundHeightAt(x,z,y){ return supportHeight(x,z,.01,y,.08); }

  function slideMove(pos,dx,dz,r,h,step,vel){
    let blocked=false;
    function axis(isX,d){
      if(!d) return;
      const sign=Math.sign(d), coord=isX?"x":"z", at=pos[coord];
      let limit=clamp(at+d,-W.bounds,W.bounds), face=null;
      if(W.terrain){
        const edge=W.def.extent[isX?0:1]-r;
        limit=clamp(limit,-edge,edge);
        const hit=W.terrain.sweep(pos,isX,limit,r,h,step);
        limit=hit.limit;face=hit.face;
        if(step>0){
          const tx=isX?limit:pos.x,tz=isX?pos.z:limit;
          const rise=W.terrain.floor(tx,tz,r-.001,pos.y+step+.001);
          if(rise>pos.y&&!headroomAt(tx,tz,rise,h,r-.002))limit=at;
        }
      }
      const candidates=isX
        ? colliderRect(Math.min(at,limit)-r-1,Math.max(at,limit)+r+1,pos.z-r-1,pos.z+r+1)
        : colliderRect(pos.x-r-1,pos.x+r+1,Math.min(at,limit)-r-1,Math.max(at,limit)+r+1);
      for(const b of candidates){
        if(b.dead) continue;
        if(pos.y+h<=b.bottom+.001 || pos.y>=b.top-.001) continue;
        if(isX ? (pos.z+r<=b.minZ+.00001||pos.z-r>=b.maxZ-.00001)
               : (pos.x+r<=b.minX+.00001||pos.x-r>=b.maxX-.00001)) continue;
        const plane=isX?(sign>0?b.minX-r:b.maxX+r):(sign>0?b.minZ-r:b.maxZ+r);
        if((plane-at)*sign<-.0001||(limit-plane)*sign<=0) continue;
        if(b.top<=pos.y+step && headroomAt(isX?limit:pos.x,isX?pos.z:limit,b.top,h,r-.002)) continue;
        limit=plane; face=b;
      }
      const x=isX?limit:pos.x,z=isX?pos.z:limit;
      for(const ramp of W.ramps){
        if(overlap(x,z,ramp,.045)&&rampHeightAt(ramp,x,z)>pos.y+step+.18){
          limit=at;face=ramp;break;
        }
      }
      if(face){
        blocked=true;
        SLIDE.top=face.top??0; SLIDE.nx=isX?-sign:0; SLIDE.nz=isX?0:-sign;
      }
      if(vel&&limit!==at+d) vel[coord]=0;
      pos[coord]=limit;
    }
    axis(true,dx); axis(false,dz);
    return blocked;
  }

  function separateFromEnemies(){
    if(P.mantle) return;
    for(const e of enemies){
      if(e.dead||Math.abs(e.pos.y-P.pos.y)>1.5) continue;
      const dx=P.pos.x-e.pos.x,dz=P.pos.z-e.pos.z,d=Math.hypot(dx,dz),gap=PM.radius+AI.radius-d;
      if(gap<=0) continue;
      const nx=d?dx/d:1, nz=d?dz/d:0;
      slideMove(P.pos,nx*gap*.52,nz*gap*.52,PM.radius,P.crouch?PM.crouchH:PM.stand,0);
      moveCollide(e.pos,-nx*gap*.48,-nz*gap*.48,AI.radius,AI.height,0);
    }
  }
  // A walkable grid is rebuilt on deployment and after a barrel disappears.
  // Each cell stores its neighbours. Diagonal moves require both side cells.
  let nav;
  function buildNavigation(deploying=false){
    const step=AI.cellSize, half=Math.floor((W.bounds-1)/step), n=2*half+1;
    const cells=Array(n*n).fill(null), open=[];
    for(let z=0;z<n;z++) for(let x=0;x<n;x++){
      const p=new THREE.Vector3((x-half)*step,0,(z-half)*step);
      if(W.def.extent&&(Math.abs(p.x)>=W.def.extent[0]||Math.abs(p.z)>=W.def.extent[1]))continue;
      if(!isClear(p.x,p.z,AI.radius+.12)||collidesAt(p.x,p.z,AI.radius+.12,0,AI.height,0)) continue;
      const id=z*n+x;
      cells[id]={p,id,adj:[]}; open.push(cells[id]);
    }
    for(const v of open) for(const dx of [-1,0,1]) for(const dz of [-1,0,1]){
      const i=v.id,j=i+dx+dz*n;
      if(i===j||!cells[j]||Math.abs(i%n-j%n)>1||!cells[i+dx]||!cells[i+dz*n]) continue;
      const mid=v.p.clone().lerp(cells[j].p,.5);
      if(!collidesAt(mid.x,mid.z,AI.radius+.03,0,AI.height,0)) v.adj.push(j);
    }
    const queue=new Int32Array(n*n), prev=new Int32Array(n*n);
    function nearest(p,reachable=false){
      const id=(Math.round(p.z/step)+half)*n+Math.round(p.x/step)+half;
      if(cells[id]&&(!reachable||cells[id].linked)) return cells[id];
      let best,d=Infinity;
      for(const v of open){
        if(reachable&&!v.linked) continue;
        const f=v.p.distanceToSquared(p);
        if(f<d){d=f;best=v;}
      }
      return best;
    }
    function search(start,goal){
      prev.fill(-1);
      let head=0,tail=1;
      queue[0]=start.id;prev[start.id]=start.id;
      while(head<tail){
        const k=queue[head++];
        if(k===goal?.id) break;
        for(const next of cells[k].adj) if(prev[next]<0){prev[next]=k;queue[tail++]=next;}
      }
    }
    // Pick the connected component with the most authored floor points.
    // Large empty areas outside the model would otherwise win by cell count.
    if(deploying&&W.terrain){
      const components=[];
      for(const v of open){
        if(v.component)continue;
        const component=[];
        components.push(component);
        const stack=[v];v.component=component;
        while(stack.length){
          for(const j of stack.pop().adj){
            if(cells[j].component)continue;
            cells[j].component=component;stack.push(cells[j]);
          }
        }
      }
      for(const p of W.waypoints){
        const cell=nearest(p);
        if(cell.p.distanceToSquared(p)<1)cell.component.push(p);
      }
      const primary=components.sort((a,b)=>b.length-a.length)[0];
      if(primary?.length&&nearest(P.pos).component!==primary){
        W.def.spawn=W.selectSpawn(primary);
        resetPlayer();
      }
    }
    search(nearest(P.pos));
    for(const v of open) v.linked=prev[v.id]>=0;
    const reachable=p=>nearest(p,true).p.distanceToSquared(p)<1.12**2;
    W.waypoints=W.waypoints.filter(reachable);
    W.covers=W.covers.filter(c=>reachable(c.pos));
    if(!W.waypoints.length)W.waypoints=open.filter(v=>v.linked).map(v=>v.p);
    function route(a,b){
      const from=nearest(a,true),to=nearest(b,true);
      search(from,to);
      const path=[];
      for(let i=to.id;i!==from.id&&i>=0;i=prev[i]) path.push(cells[i].p);
      return path;
    }
    return {route,nearest};
  }

  function pursue(e,goal,speed,dt){
    e.routeT-=dt;
    if(!e.path||e.routeT<=0||e.goal.distanceToSquared(goal)>6){
      e.path=nav.route(e.pos,goal); e.routeT=rand(1.4,2.1); e.goal=goal.clone();
    }
    while(e.path.length&&e.path.at(-1).distanceToSquared(e.pos)<.43) e.path.pop();
    const next=e.path.at(-1)||goal;
    return steerMove(e,next.x-e.pos.x,next.z-e.pos.z,speed,dt,true);
  }

  function findSpawn(){
    const [min,max]=AI.spawnDistance;
    let best=null,score=-Infinity;
    const forward=new THREE.Vector3(-Math.sin(P.yaw),0,-Math.cos(P.yaw));
    for(const p of W.waypoints){
      const d=p.distanceTo(P.pos);
      if(d<min||enemies.some(e=>!e.dead&&e.pos.distanceToSquared(p)<18)) continue;
      const facing=forward.dot(_v1.subVectors(p,P.pos).normalize());
      const first=G.wave===1&&enemies.length===0;
      const angle=first?facing*24:G.wave===1?facing*14:(facing<.55?7:0);
      let s=angle-Math.abs(d-(first?AI.contactDistance:(min+max)/2))+rand(0,10);
      if(first&&facing>.65&&hasLOS(playerChest(_v2),_v3.copy(p).setY(1.4))) s+=40;
      if(s>score){score=s; best=p;}
    }
    return best||W.waypoints.reduce((a,b)=>a.distanceTo(P.pos)>b.distanceTo(P.pos)?a:b);
  }
  /* ============================ ENEMIES: TACTICAL AI ============================ */
  /* A finite state machine — PATROL → INVESTIGATE → COMBAT ⇄ COVER — with
     field-of-view raycast perception, hearing, flanking, cover breaks,
     burst discipline and squad alerting. */
  function spawnEnemy(type){
    const def=ENEMY_TYPES[type], diff=DIFFS[G.diff];
    const model=buildSoldier(type);

    const best=findSpawn();
    model.root.position.copy(best);
    model.root.scale.setScalar(def.scale);
    scene.add(model.root);
    const e={ type, def, model, pos:model.root.position, yaw:rand(0,TAU),
      hp:def.hp*diff.hp, maxHp:def.hp*diff.hp, state:"patrol",
      waypoint:pick(W.waypoints), lastKnown:best.clone(), see:false, alerted:false,
      perceiveT:rand(0,.15), reaction:0, burstLeft:0, fireT:0, burstT:rand(.3,1),
      strafeDir:Math.random()<.5?-1:1, strafeT:rand(1.5,4), flank:rand(-1,1),
      coverT:rand(5,11), coverSpot:null, coverWait:0, lookT:0, phase:rand(0,TAU),
      speedCur:0, aim:0, crouch:0, flashT:0, stagger:0, dead:false, deathT:0,
      muzzleT:0, stuckT:0, lastPos:best.clone(), distToPlayer:99 };
    e.routeT=0; e.searchT=0;
    e.yaw=Math.atan2(P.pos.x-best.x,P.pos.z-best.z);
    e.state="investigate";
    e.lastKnown.copy(P.pos);
    e.relayAt=G.time+AI.radioDelay;
    model.hit.forEach(m=>m.userData.enemy=e);
    enemies.push(e);
    return e;
  }

  function clearEnemies(){
    for(const e of enemies) release(e.model.root);
    enemies.length=0;
  }

  function alertEnemy(e,where,hard){
    e.lastKnown.copy(where); e.alerted=true;
    if(e.state==="patrol") e.state=hard?"combat":"investigate";
    if(hard&&e.state==="investigate") e.state="combat";
  }

  function alertByNoise(pos,radius){
    for(const e of enemies){
      if(e.dead) continue;
      if(e.pos.distanceTo(pos)<radius) alertEnemy(e,pos,e.pos.distanceTo(pos)<radius*.55);
    }
  }

  function perceive(e){
    const eye=_v1.set(e.pos.x,e.pos.y+1.66*e.def.scale,e.pos.z);
    const chest=playerChest(_v2);
    const dist=eye.distanceTo(chest);
    e.distToPlayer=dist;

    const sightRange=W.def.sight;
    if(P.noise>dist&&!e.see) alertEnemy(e,P.pos,false);
    // In a wave, periodic coarse sector orders bring stragglers back into play.
    if(!e.see&&G.time>=e.relayAt){
      e.relayAt=G.time+AI.radioDelay;
      alertEnemy(e,nav.nearest(P.pos.clone().add(_v4.set(rand(-3,3),0,rand(-3,3))),true).p,false);
    }
    let see=false;
    if(dist<sightRange && !P.dead){
      _v3.subVectors(chest,eye).normalize();
      const facing=Math.atan2(_v3.x,_v3.z);
      const fov = e.alerted?AI.alertAngle:AI.visionAngle;
      if(dist<AI.nearVision || Math.abs(angDiff(facing,e.yaw))<fov) see=!obscured(eye,chest)&&hasLOS(eye,chest);
    }
    if(see && !e.see){
      e.reaction=DIFFS[G.diff].reaction*rand(.75,1.3)*(e.alerted?.65:1);
      // the squad hears the contact call
      for(const o of enemies) if(o!==e&&!o.dead&&o.pos.distanceTo(e.pos)<AI.squadRadio) alertEnemy(o,P.pos,false);
    }
    e.see=see;
    if(see){ e.lastKnown.copy(P.pos); e.alerted=true;
      if(e.state==="patrol"||e.state==="investigate") e.state="combat"; }
  }

  function steerMove(e,dirX,dirZ,speed,dt,routed=false){
    const len=Math.hypot(dirX,dirZ);
    if(len<.001||speed<=0){ e.speedCur=damp(e.speedCur,0,8,dt); return 0; }
    dirX/=len; dirZ/=len;
    // probe ahead; if a wall is there, slide around it rather than grinding
    const probe=1.5;
    if(!routed&&collidesAt(e.pos.x+dirX*probe,e.pos.z+dirZ*probe,AI.radius,0,AI.height,0)){
      const side=e.strafeDir;
      for(const a of [.7*side,-.7*side,1.3*side,-1.3*side,1.9*side]){
        const c=Math.cos(a), s=Math.sin(a);
        const nx=dirX*c-dirZ*s, nz=dirX*s+dirZ*c;
        if(!collidesAt(e.pos.x+nx*probe,e.pos.z+nz*probe,AI.radius,0,AI.height,0)){ dirX=nx; dirZ=nz; break; }
      }
    }
    for(const o of enemies){                                  // personal space
      if(o===e||o.dead) continue;
      const dx=e.pos.x-o.pos.x, dz=e.pos.z-o.pos.z, d=Math.hypot(dx,dz);
      if(d>0.01&&d<1.7){ dirX+=dx/d*(1.7-d)*1.1; dirZ+=dz/d*(1.7-d)*1.1; }
    }
    const l2=Math.hypot(dirX,dirZ)||1; dirX/=l2; dirZ/=l2;
    e.speedCur=damp(e.speedCur,speed,5,dt);
    const before=_v4.copy(e.pos);
    moveCollide(e.pos,dirX*e.speedCur*dt,dirZ*e.speedCur*dt,AI.radius,AI.height,0);
    // if we have been grinding a corner, break off and pick a new angle
    if(before.distanceTo(e.pos)<e.speedCur*dt*.25 && e.speedCur>1){
      e.stuckT+=dt;
      if(e.stuckT>.7){ e.routeT=0; e.stuckT=0; e.strafeDir*=-1; e.flank=rand(-1.3,1.3);
        if(e.state==="patrol") e.waypoint=pick(W.waypoints); }
    } else e.stuckT=0;
    return Math.atan2(dirX,dirZ);
  }

  function faceToward(e,targetYaw,dt,rate=4.2){
    const d=angDiff(targetYaw,e.yaw);
    e.yaw+=clamp(d,-rate*dt,rate*dt);
  }

  function pickCover(e){
    let best=null, bestScore=-1e9;
    for(let i=0;i<40;i++){
      const c=pick(W.covers); if(!c) break;
      const dE=c.pos.distanceTo(e.pos), dP=c.pos.distanceTo(P.pos);
      if(dE>AI.coverRange||dP<7||enemies.some(o=>o!==e&&o.state==="cover"&&o.coverSpot===c)||
         hasLOS(playerChest(_v2),_v3.copy(c.pos).setY(.94))) continue;
      // the obstacle should sit between the spot and the player
      _v1.subVectors(P.pos,c.pos).normalize();
      const shield=-(c.nx*_v1.x+c.nz*_v1.z);
      const score=shield*AI.coverRange-dE*1.1+Math.min(dP,26)*.5+rand(0,5);
      if(score>bestScore){ bestScore=score; best=c; }
    }
    return best;
  }

  function enemyShoot(e){
    const diff=DIFFS[G.diff];
    const from=e.model.muzzle.getWorldPosition(new THREE.Vector3());
    const chest=playerChest(new THREE.Vector3());
    const dist=from.distanceTo(chest);

    // The last perception sample may be stale. Verify both eyes and muzzle
    // at the instant of the shot, including when the muzzle clips through cover.
    const eye=e.pos.clone().setY(e.pos.y+1.6*e.def.scale-e.crouch*.34);
    if(obscured(eye,chest)||!hasLOS(eye,chest)||!hasLOS(eye,from)||!hasLOS(from,chest)){
      e.burstLeft=0; e.strafeT=0;return;
    }
    if(enemies.some(o=>{
      if(o===e||o.dead) return false;
      const aim=chest.clone().sub(from), delta=o.pos.clone().sub(from);
      delta.y+=1.28;
      const u=delta.dot(aim)/aim.lengthSq();
      return u>0&&u<1&&delta.addScaledVector(aim,-u).lengthSq()<.26;
    }))return;
    e.model.flash.visible=true; e.muzzleT=.05;
    e.model.flash.material.rotation=rand(0,TAU);
    e.model.flash.scale.setScalar(rand(.42,.68));
    if(dist<26) flashLight(from,0xffb060,26,15);
    // fairness model: range, your speed, your stance and the threat level
    const playerSpeed=Math.hypot(P.vel.x,P.vel.z);
    let acc=diff.acc*(e.type==="rusher"?(dist<11?1.25:.4):e.type==="warden"?1.18:1);
    acc*=clamp(1.18-dist/58,.28,1.12);
    acc*=clamp(1-playerSpeed*.075,.42,1);
    if(P.crouch) acc*=.78;
    if(!P.grounded) acc*=.7;
    if(e.speedCur>2.2) acc*=.72;
    const hit=Math.random()<clamp(acc,.05,.66);
    const target=chest.clone();
    if(!hit){
      const miss=rand(.45,1.7), a=rand(0,TAU);
      target.x+=Math.cos(a)*miss; target.z+=Math.sin(a)*miss;
      target.y+=rand(-.7,1.0);
    } else {
      target.x+=rand(-.14,.14); target.y+=rand(-.3,.34); target.z+=rand(-.14,.14);
    }
    // trace the round into the world so misses chew the cover you are behind
    _v1.subVectors(target,from).normalize();

    const obstacle=traceWorld(from,_v1,hit?from.distanceTo(target):110);
    const hits=obstacle?[obstacle]:[];
    const end=hits.length?hits[0].point:target.clone().addScaledVector(_v1,hit?0:26);
    spawnTracer(from,end,e.type==="warden"?0xff5a3c:e.type==="heavy"?0xff8a4e:0xffb066,e.type==="heavy"||e.type==="warden"?.013:.0105,.1);
    if(hits.length){
      const n=hits[0].face?hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld)
                          :new THREE.Vector3(0,1,0);
      impactFX(hits[0].point,n,"dust");
      if(hits[0].object!==W.groundMesh) spawnDecal(hits[0].point,n,.16);
    }
    const pan=clamp(_v2.subVectors(e.pos,P.pos).normalize()
      .dot(_v3.set(Math.cos(P.yaw),0,-Math.sin(P.yaw))),-1,1);
    Snd.shot(e.type==="warden"?"bullpup":e.type==="rusher"?"ar":e.type==="heavy"?"drum":"enemy",clamp(9/(dist+6),.06,.85),pan);

    if(hit&&!obstacle){
      damagePlayer(e.def.dmg*diff.dmg*rand(.8,1.2)*Math.min(1,AI.openingDamage+(G.wave-1)*AI.damageGrowth),e.pos);
      if(e.def.push) applyPlayerImpulse(_v1.x*e.def.push,0,_v1.z*e.def.push);
    }
    else if(dist<22&&Math.random()<.55) Snd.whiz(pan);
  }

  function updateEnemy(e,dt,t){
    const m=e.model;

    if(e.dead){ V.animateSoldier(e,dt,t,0,0);return; }
    if(e.state==="cover"&&G.time>e.coverDeadline){e.state="investigate";e.coverSpot=null;}
    e.perceiveT-=dt;
    if(e.perceiveT<=0){ e.perceiveT=rand(...AI.perception); perceive(e); }
    if(e.muzzleT>0){ e.muzzleT-=dt; if(e.muzzleT<=0) m.flash.visible=false; }
    e.flashT=Math.max(0,e.flashT-dt*6);
    e.stagger=Math.max(0,e.stagger-dt*3.2);
    const diff=DIFFS[G.diff];
    const run=e.def.speed*diff.speed;
    const dist=e.pos.distanceTo(P.pos);
    let moveYaw=null, wantAim=0, wantCrouch=0;
    e.strafeT-=dt;
    if(e.strafeT<=0){ e.strafeT=rand(1.6,4.2); e.strafeDir*=-1; e.flank=rand(-1,1); }

    if(e.state==="patrol"){
      if(!e.waypoint||e.pos.distanceTo(e.waypoint)<2.2) e.waypoint=pick(W.waypoints);
      if(e.waypoint){
        moveYaw=pursue(e,e.waypoint,run*.42,dt);
        if(moveYaw!==0) faceToward(e,moveYaw,dt,2.4);
      }
    } else if(e.state==="investigate"){
      const d=Math.hypot(e.pos.x-e.lastKnown.x,e.pos.z-e.lastKnown.z);
      if(d>3){
        moveYaw=pursue(e,e.lastKnown,run*.78,dt);
        if(moveYaw!==0) faceToward(e,moveYaw,dt,3.2);
        wantAim=.55;
      } else {
        e.speedCur=damp(e.speedCur,0,7,dt); wantAim=.7;
        e.lookT+=dt; faceToward(e,e.yaw+Math.sin(e.lookT*1.5)*1.4,dt,1.6);
        if(e.lookT>AI.searchTime){ e.lookT=0; e.state="patrol"; e.alerted=false; }
      }
    } else if(e.state==="cover"){
      wantAim=.35;
      if(!e.coverSpot){ e.state="combat"; }
      else if(e.pos.distanceTo(e.coverSpot.pos)>1.3){
        moveYaw=pursue(e,e.coverSpot.pos,run*1.05,dt);
        if(moveYaw!==0) faceToward(e,moveYaw,dt,4);
      } else {
        e.speedCur=damp(e.speedCur,0,9,dt); wantCrouch=1; wantAim=e.see?1:.5;
        faceToward(e,Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z),dt,4);
        e.coverWait-=dt;
        if(e.coverWait<=0||dist<6){ e.state="combat"; e.coverT=rand(...AI.coverCooldown); e.strafeDir*=-1; }
      }
    } else {   /* combat */
      wantAim=e.see?1:.65;
      const goal=e.see?P.pos:e.lastKnown;
      const dx=goal.x-e.pos.x, dz=goal.z-e.pos.z, d=Math.hypot(dx,dz)||1;
      const ux=dx/d, uz=dz/d;
      if(e.see){
        faceToward(e,Math.atan2(P.pos.x-e.pos.x,P.pos.z-e.pos.z),dt,5.2);
        e.coverT-=dt;
        const hurt=e.hp<e.maxHp*.42;
        if(e.type!=="rusher"&&dist>10&&(e.coverT<=0||(hurt&&Math.random()<dt*.35))){
          const c=pickCover(e);
          if(c){ e.coverSpot=c; e.coverDeadline=G.time+AI.maxPursuit; e.coverWait=rand(...AI.coverWait); e.state="cover"; }
          else e.coverT=rand(3,6);
        }
        const pref=e.def.range*(e.type==="rifleman"?.85+((e.flank+1)/2)*.4:1);
        let mx=0,mz=0,speed=0;
        if(dist>pref+4){          // close the distance, but on a flanking line
          mx=ux-uz*e.flank*.55; mz=uz+ux*e.flank*.55; speed=run;
        } else if(dist<pref-6&&e.type!=="rusher"){
          mx=-ux*.7-uz*e.strafeDir*.7; mz=-uz*.7+ux*e.strafeDir*.7; speed=run*.62;
        } else {                  // in range: strafe between bursts, plant to fire
          mx=-uz*e.strafeDir; mz=ux*e.strafeDir;
          speed=e.burstLeft>0?run*.14:run*.46;
          if(e.type==="heavy") speed*=.5;
        }
        if(e.stagger>.35) speed*=.25;
        steerMove(e,mx,mz,speed,dt);
      } else {
        if(d>3.2){
          moveYaw=pursue(e,goal,run*.94,dt);
          if(moveYaw!==0) faceToward(e,moveYaw,dt,3.6);
        } else { e.state="investigate"; e.lookT=0; }
      }
    }

    /* trigger discipline */
    if(G.time>=director.openingGrace&&e.see&&e.state!=="patrol"&&dist<AI.fireRange&&e.stagger<.6){
      e.reaction-=dt;
      if(e.reaction<=0){
        if(e.burstLeft>0){
          e.fireT-=dt;
          if(e.fireT<=0){ e.fireT=e.def.interval*rand(.9,1.18); e.burstLeft--; enemyShoot(e); }
        } else {
          e.burstT-=dt;
          if(e.burstT<=0){
            e.burstLeft=randi(e.def.burst[0],e.def.burst[1]);
            e.burstT=rand(e.def.burstGap[0],e.def.burstGap[1])*(e.type==="rusher"&&dist>13?2.2:1);
            e.fireT=0;
          }
        }
      }
    } else { e.burstLeft=0; e.burstT=Math.max(e.burstT,.25); }


    if(e.lastWound!==undefined&&G.time-e.lastWound<C.hud.enemyBarTime){
      const chest=_v2.copy(e.pos).setY(e.pos.y+1.35*e.def.scale-e.crouch*.34);
      e.marked=hasLOS(camera.position,chest);
    }else e.marked=false;
    V.animateSoldier(e,dt,t,wantAim,wantCrouch);
  }

  function damageEnemy(e,dmg,part,point,normal,opts={}){
    if(e.dead) return false;
    let d=dmg;
    if(part!=="head"&&e.def.armor) d*=e.def.armor;
    e.hp-=d; e.flashT=1;e.lastWound=G.time;
    e.stagger=Math.min(1,e.stagger+(part==="head"?.75:.42));
    alertEnemy(e,P.pos,true);
    if(e.state==="cover"&&Math.random()<.5) e.coverWait=Math.min(e.coverWait,.4);
    if(e.hp>0) return false;
    e.dead=true; e.deathT=0;
    e.deathDir=opts.blast?(Math.random()<.5?-1:1):1;
    e.deathRoll=rand(-.35,.35);
    e.model.flash.visible=false;
    G.kills++; G.waveKills++;
    const head=part==="head";
    if(head) G.headshots++;
    const gained=Math.round((e.def.score+(head?score.headshot:0)+(opts.blast?score.blast:0))*DIFFS[G.diff].score);
    G.score+=gained;
    killfeed(text()[e.type]+(head?" · "+text().head:opts.blast?" · "+text().blast:""),"+"+gained);
    if(Math.random()<((e.type==="heavy"||e.type==="warden")?C.supplies.heavyDropChance:C.supplies.dropChance)){
      const p=pickup(pick((e.type==="heavy"||e.type==="warden")?["health","armor","ammo"]:["health","ammo","ammo"]),
        e.pos.x,e.pos.z);
      p.once=true;
    }
    return true;
  }

  // Player controller: acceleration, jump buffer, ledges, step and eye smoothing.
  Object.assign(P,{ slideT:0, slideX:0, slideZ:0, coyote:0, jumpBuf:0, jumpHold:0, jumping:false,
    stepOff:0, mantle:null, mantleCool:0, crouchPrev:false, noise:0, rcPitch:0, rcYaw:0, tilt:0, airT:0 });
  function resetPlayerPhysics(){
    Object.assign(P,{ slideT:0, coyote:0, jumpBuf:0, jumpHold:0, jumping:false, stepOff:0, mantle:null,
      mantleCool:0, crouchPrev:false, noise:0, rcPitch:0, rcYaw:0, tilt:0, airT:0 });
  }

  function applyPlayerImpulse(ix,iy,iz){
    P.vel.x+=ix; P.vel.z+=iz;
    if(iy){ P.vy+=iy; if(iy>0){ P.grounded=false; P.mantle=null; } }
    P.slideT=0;
  }

  function updatePlayer(dt,t){
    const k=input.keys;
    let ix=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+input.stickX;
    let iz=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)+input.stickY;
    const il=Math.hypot(ix,iz); if(il>1){ ix/=il; iz/=il; }
    const wishLen=Math.min(1,il);
    const crouchHeld=!!(k.KeyC||k.ControlLeft||P.crouchToggle);
    if(input.jumpQueued){ P.jumpBuf=PM.buffer; if(input.touch) P.jumpHold=.26; input.jumpQueued=false; }
    P.jumpBuf=Math.max(0,P.jumpBuf-dt); P.jumpHold=Math.max(0,P.jumpHold-dt);
    P.mantleCool=Math.max(0,P.mantleCool-dt);
    const jumpHeld=!!(k.Space||P.jumpHold>0);

    const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), rx=Math.cos(P.yaw), rz=-Math.sin(P.yaw);
    let wdx=fx*iz+rx*ix, wdz=fz*iz+rz*ix;
    const wl=Math.hypot(wdx,wdz); if(wl>1e-4){ wdx/=wl; wdz/=wl; }

    /* ---- stance ---- */
    const sprintWanted=(k.ShiftLeft||k.ShiftRight||input.touchSprint)&&iz>.35&&P.ads<.3&&!P.adsHeld&&!input.fire;
    const hSpeed0=Math.hypot(P.vel.x,P.vel.z);
    if(crouchHeld&&!P.crouchPrev&&P.grounded&&hSpeed0>PM.slideMin&&P.slideT<=0&&!P.mantle){
      P.slideT=PM.slideTime;                                   // sprint → crouch = slide
      const sp=Math.max(hSpeed0,PM.slideBoost);
      P.slideX=P.vel.x/hSpeed0; P.slideZ=P.vel.z/hSpeed0;
      P.vel.x=P.slideX*sp; P.vel.z=P.slideZ*sp;
      Snd.step(true,W.def.surface);
    }
    P.crouchPrev=crouchHeld;
    const sliding=P.slideT>0;
    const wantStand=!crouchHeld&&!sliding;
    if(wantStand&&P.crouch&&!headroomAt(P.pos.x,P.pos.z,P.pos.y,PM.stand,PM.radius-.002)) P.crouch=true;   // stuck under a gap
    else P.crouch=crouchHeld||sliding;
    P.sprinting=!!(sprintWanted&&P.grounded&&il>.2&&!P.crouch&&!sliding);
    let maxSpeed=P.crouch?PM.crouch:P.sprinting?PM.sprint:PM.walk;
    if(P.ads>.5) maxSpeed=Math.min(maxSpeed,PM.ads);
    if(WEAPONS[P.weapon].scope) maxSpeed*=.94;
    if(WEAPONS[P.weapon].melee) maxSpeed*=1.07;
    const wishSpeed=maxSpeed*wishLen;
    const height=P.crouch?PM.crouchH:PM.stand;

    /* ---- integrate at 120 Hz ---- */
    const SUB=PM.substeps, h=dt/SUB;
    for(let s=0;s<SUB;s++){
      if(P.mantle){ stepMantle(h); continue; }
      const wasGrounded=P.grounded;
      if(P.grounded) P.coyote=PM.coyote; else P.coyote=Math.max(0,P.coyote-h);
      P.airT=P.grounded?0:P.airT+h;

      /* horizontal forces */
      if(P.grounded){
        if(sliding){
          // low friction glide, tiny steering, ends when the speed is gone
          P.slideT-=h;
          const sp=Math.hypot(P.vel.x,P.vel.z), ns=Math.max(0,sp-sp*PM.slideFriction*h-1.2*h);
          if(sp>1e-3){ P.vel.x*=ns/sp; P.vel.z*=ns/sp; }
          P.vel.x+=wdx*3.2*h*wishLen; P.vel.z+=wdz*3.2*h*wishLen;
          if(ns<PM.slideStop||P.slideT<=0){ P.slideT=0; }
        } else {
          const sp=Math.hypot(P.vel.x,P.vel.z);
          if(sp>1e-3){
            const drop=Math.max(sp,PM.stopSpeed)*PM.friction*h, ns=Math.max(0,sp-drop)/sp;
            P.vel.x*=ns; P.vel.z*=ns;
          }
          if(wishLen>.01){
            const cur=P.vel.x*wdx+P.vel.z*wdz, add=wishSpeed-cur;
            if(add>0){ const a=Math.min(add,PM.accel*wishSpeed*h); P.vel.x+=wdx*a; P.vel.z+=wdz*a; }
          }
        }
      } else if(wishLen>.01){
        const cur=P.vel.x*wdx+P.vel.z*wdz, add=Math.min(wishSpeed,PM.airCap)-cur;
        if(add>0){ const a=Math.min(add,PM.airAccel*wishSpeed*h); P.vel.x+=wdx*a; P.vel.z+=wdz*a; }
      }

      /* jump (buffered, with coyote grace) */
      if(P.jumpBuf>0&&(P.grounded||P.coyote>0)&&!P.mantle){
        P.vy=P.crouch&&!sliding?PM.jumpCrouch:PM.jump;
        P.grounded=false; P.coyote=0; P.jumpBuf=0; P.jumping=true; P.pos.y+=.002;
        if(sliding){ P.slideT=0; }
        Snd.step(false,W.def.surface);
      }
      if(!P.grounded&&P.jumping&&!jumpHeld&&P.vy>2.4){ P.vy*=.55; P.jumping=false; }   // tap = short hop

      /* move */
      const step=P.grounded?PM.step:.08;
      const blocked=slideMove(P.pos,P.vel.x*h,P.vel.z*h,PM.radius,height,step,P.vel);

      /* ledge grab */
      if(blocked&&P.mantleCool<=0&&wishLen>.3&&(P.jumping||!P.grounded||P.jumpBuf>0)&&P.vy>-3.5){
        const rise=SLIDE.top-P.pos.y;
        if(rise>=PM.mantleMin&&rise<=PM.mantleMax&&(wdx*-SLIDE.nx+wdz*-SLIDE.nz)>.5){
          const ex=P.pos.x-SLIDE.nx*(PM.radius+.34), ez=P.pos.z-SLIDE.nz*(PM.radius+.34);
          if(headroomAt(ex,ez,SLIDE.top,PM.stand,PM.radius-.002)&&headroomAt(P.pos.x,P.pos.z,SLIDE.top,PM.stand,PM.radius-.002)&&
             supportHeight(ex,ez,PM.radius,SLIDE.top-.05,.12)>=SLIDE.top-.02){
            P.mantle={sx:P.pos.x,sy:P.pos.y,sz:P.pos.z,ex,ey:SLIDE.top,ez,t:0,dur:PM.ledgeGrabTime+rise*PM.ledgeGrabRise};
            P.vel.set(0,0,0); P.vy=0; P.jumping=false; P.slideT=0; P.mantleCool=PM.ledgeCooldown;
            continue;
          }
        }
      }

      /* vertical */
      if(P.grounded){
        const ground=supportHeight(P.pos.x,P.pos.z,PM.radius,P.pos.y,PM.step);
        if(ground>P.pos.y+.0005){ P.stepOff-=ground-P.pos.y; P.pos.y=ground; }
        else if(ground<P.pos.y-PM.rolloff){ P.grounded=false; P.vy=0; }                 // walked off a ledge
        else if(ground<P.pos.y-.0005){ P.stepOff+=P.pos.y-ground; P.pos.y=ground; } // glued to stairs
      }
      if(!P.grounded){
        P.vy-=PM.gravity*h;
        let ny=P.pos.y+P.vy*h;
        if(P.vy>0){
          const ceil=ceilingAt(P.pos.x,P.pos.z,P.pos.y,height,PM.radius-.002);
          if(ny+height>ceil){ ny=ceil-height; P.vy=0; P.jumping=false; }
        } else {
          const sup=supportHeight(P.pos.x,P.pos.z,PM.radius,P.pos.y,.06);   // swept: highest floor we could land on
          if(ny<=sup){
            const impact=-P.vy;
            ny=sup; P.grounded=true; P.vy=0; P.jumping=false;
            P.landDip=Math.min(.26,impact*.021);
            if(impact>3.5){ Snd.land(); P.noise=Math.max(P.noise,impact>8?15:9); }
            if(impact>PM.fallThreshold) damagePlayer((impact-PM.fallThreshold)*(P.crouch?5:7),null);
            addShake(Math.min(.25,impact*.014));
            if(impact>7&&crouchHeld&&hSpeed0>4){ P.vel.x*=1.08; P.vel.z*=1.08; }    // roll out of it
          }
        }
        P.pos.y=ny;
      }
      if(!wasGrounded&&P.grounded&&P.jumpBuf>0) P.coyote=PM.coyote;   // bunny-hop friendly
    }
    separateFromEnemies();

    /* ---- smoothing + feel ---- */
    P.stepOff=damp(P.stepOff,0,16,dt);
    P.crouchT=damp(P.crouchT,P.crouch?1:0,P.slideT>0?18:10,dt);
    P.eye=lerp(PM.eye,P.slideT>0?PM.slideEye:PM.crouchEye,P.crouchT);
    if(P.crouch) P.eye=Math.min(P.eye,ceilingAt(P.pos.x,P.pos.z,P.pos.y,PM.crouchH,PM.radius)-P.pos.y-.08);
    P.landDip=damp(P.landDip,0,7,dt);
    P.tilt=damp(P.tilt,P.slideT>0?-.055:0,9,dt);

    const hSpeed=Math.hypot(P.vel.x,P.vel.z);
    if(P.grounded&&hSpeed>.6&&P.slideT<=0){
      P.bobPhase+=dt*(4.4+hSpeed*1.35);
      P.bobAmp=damp(P.bobAmp,Math.min(1,hSpeed/6),6,dt);
      P.stepAcc+=hSpeed*dt;
      if(P.stepAcc>(P.sprinting?3.4:2.7)){ P.stepAcc=0; Snd.step(P.sprinting,W.def.surface); }
    } else P.bobAmp=damp(P.bobAmp,0,6,dt);

    // how loud are we? (the AI listens)
    const noiseTarget=P.slideT>0?PM.slideNoise:P.sprinting?PM.sprintNoise:P.crouch?(hSpeed>.6?PM.crouchNoise:0):(hSpeed>.6?PM.walkNoise:0);
    P.noise=Math.max(noiseTarget,P.noise-dt*30);

    if(G.time-P.lastDamage>stats.regenDelay&&P.hp>0&&P.hp<stats.health) P.hp=Math.min(stats.health,P.hp+stats.regen*dt);

    /* ---- camera: eye, bob, recoil, shake ---- */
    P.rcPitch=damp(P.rcPitch,0,B.aimRecovery,dt); P.rcYaw=damp(P.rcYaw,0,B.kickRecovery,dt);
    G.shake=Math.max(0,G.shake-dt*2.6);
    const sh=G.shake*G.shake;
    const bobY=Math.abs(Math.cos(P.bobPhase))*.035*P.bobAmp*(1-P.ads*.75);
    const bobX=Math.sin(P.bobPhase)*.022*P.bobAmp*(1-P.ads*.75);
    let mantleDip=0, mantlePitch=0;
    if(P.mantle){ const q=P.mantle.t/P.mantle.dur; mantleDip=-Math.sin(q*Math.PI)*.22; mantlePitch=-Math.sin(q*Math.PI)*.16; }
    camera.position.set(P.pos.x+rx*bobX, P.pos.y+P.eye+bobY-P.landDip+P.stepOff+mantleDip, P.pos.z+rz*bobX);
    camera.rotation.y=P.yaw+P.rcYaw+(Math.random()-.5)*.05*sh;
    camera.rotation.x=P.pitch+P.rcPitch+mantlePitch+(Math.random()-.5)*.05*sh;
    camera.rotation.z=Math.sin(P.bobPhase)*.0045*P.bobAmp+(Math.random()-.5)*.03*sh
      -ix*.012*(1-P.ads)+P.tilt;
    const w=WEAPONS[P.weapon];
    const hipFov=camera.aspect<.8?C.controls.portraitFov:C.controls.hipFov;
    const sprintFov=P.sprinting?hipFov+4.5:P.slideT>0?hipFov+7:hipFov;
    const targetFov=lerp(sprintFov,w.fov,P.ads);
    if(Math.abs(camera.fov-targetFov)>.02){
      camera.fov=damp(camera.fov,targetFov,13,dt); camera.updateProjectionMatrix();
    }
    // shadow camera rides with the player, snapped to stop edge shimmer
    const sx=Math.round(P.pos.x/4)*4, sz=Math.round(P.pos.z/4)*4;
    sun.position.set(sx+sunDir.x*110,sunDir.y*110+8,sz+sunDir.z*110);
    sun.target.position.set(sx,0,sz);

    for(const p of W.pickups){
      if(!p.ready) continue;
      const d=Math.hypot(p.pos.x-P.pos.x,p.pos.z-P.pos.z);
      if(d<C.supplies.radius&&Math.abs(P.pos.y-p.pos.y)<2.2) collectPickup(p);
    }
  }

  function stepMantle(h){
    const m=P.mantle; m.t+=h;
    const q=clamp(m.t/m.dur,0,1);
    const up=clamp(q/.6,0,1), fwd=clamp((q-.35)/.65,0,1);
    const e=v=>v*v*(3-2*v);
    P.pos.y=lerp(m.sy,m.ey,e(up));
    P.pos.x=lerp(m.sx,m.ex,e(fwd)); P.pos.z=lerp(m.sz,m.ez,e(fwd));
    if(q>=1){
      P.mantle=null; P.grounded=true; P.vy=0; P.pos.y=m.ey;
      P.vel.set(0,0,0);
      Snd.step(false,W.def.surface); addShake(.06);
    }
  }

  function addAmmo(values){
    WEAPONS.forEach((w,i)=>{
      if(w.melee) return;
      if(w.throwable)w.mag=Math.min(w.magSize,w.mag+(values[i]||0));
      else w.ammo+=values[i]||0;
    });
  }
  function collectPickup(p){
    const amount=C.items[p.type].amount;
    let label=text()[p.type];
    if(p.type==="ammo") addAmmo(amount);
    else{
      const stat=p.type==="health"?"hp":"armor";
      const gain=Math.min(amount,(stat==="hp"?stats.health:stats.maxArmor)-P[stat]);
      if(gain<=0) return;
      P[stat]+=gain;label+=" +"+Math.ceil(gain);
    }
    p.ready=false;p.group.visible=false;p.timer=C.supplies.respawn;
    Snd.pickup();toast(label);refreshWeaponHUD(true);
  }
  let hurtT=0;
  function damagePlayer(dmg,fromPos){
    if(P.dead||G.state!=="playing") return;
    let rest=dmg;
    if(P.armor>0){
      const absorbed=Math.min(P.armor,dmg*stats.absorb);
      P.armor-=absorbed; rest=dmg-absorbed;
    }
    P.hp-=rest;
    P.lastDamage=G.time;
    G.dmgFlash=Math.min(1,G.dmgFlash+.45+rest*.02);
    addShake(.22+rest*.012);
    if(fromPos){
      const a=Math.atan2(fromPos.x-P.pos.x,fromPos.z-P.pos.z);
      // screen angle: 0 = ahead of the player
      G.dmgAngle=angDiff(a,Math.atan2(-Math.sin(P.yaw),-Math.cos(P.yaw)));
      G.dmgDirT=1.1;
    }
    if(G.time-hurtT>.18){ hurtT=G.time; Snd.hurt(); }
    if(P.hp<=0){ P.hp=0; P.dead=true; endGame(false); }
  }

  /* ============================== GUNPLAY ============================== */
  function currentSpread(){
    const w=WEAPONS[P.weapon];
    let s=lerp(w.spread,w.adsSpread,P.ads)+P.spreadBloom;
    const hSpeed=Math.hypot(P.vel.x,P.vel.z);
    s+=hSpeed*B.spreadMove*(1-P.ads*.7);
    if(!P.grounded) s+=B.spreadJump;
    if(P.crouch) s*=B.crouchScale;
    return s;
  }

  function switchWeapon(n){
    if(!WEAPONS[n]||WEAPONS[n].unavailable||(WEAPONS[n].throwable&&!WEAPONS[n].mag))return;
    if(n===P.weapon||P.switchTimer>0||G.state!=="playing") return;
    P.pendingWeapon=n; P.autoReload=0; P.switchTimer=B.switchTime; P.reloadTimer=0; P.adsHeld=false;
    A.ensureWeapon?.(WEAPONS[n].id);
    Snd.swap();
  }

  function startReload(){
    const w=WEAPONS[P.weapon];
    if(G.state!=="playing"||P.reloadTimer>0||P.switchTimer>0||w.melee||w.throwable||w.mag>=w.magSize||w.ammo<=0) return;
    P.reloadTimer=P.reloadTotal=w.reload*(w.mag===0?B.emptyReload:1);
    Snd.reload(w.id);
  }

  function explodeBarrel(b){
    if(!b.alive) return;
    b.alive=false; b.group.visible=false;
    if(b.collider) b.collider.dead=true;
    const oi=W.occluders.indexOf(b.mesh); if(oi>=0) W.occluders.splice(oi,1);
    detonate(b.pos.clone().add(new THREE.Vector3(0,.3,0)),b);
  }
  function detonate(p,b=null){
    burst(sparks,p,new THREE.Vector3(0,1,0),70,13,.8,.13,
      [0xffd9a0,0xff9a3e,0xff6a26,0xfff2d8],{grav:5,drag:1.6,spread:1.6,grow:1.4});
    burst(sparks,p,null,36,19,.55,.06,[0xffe2b0,0xffab4e],{grav:14,drag:.7,spread:1.8});
    burst(dustP,p,new THREE.Vector3(0,1,0),30,5.5,2.2,.55,
      [0x2c2824,0x453c32,0x1e1c1a],{grav:-1.6,drag:1.5,spread:1.3,grow:3.2,alpha:.62});
    burst(dustP,p,null,22,9,1.1,.1,DUST_TONE[W.def.id],{grav:12,drag:.6,spread:1.8});
    spawnGlow(p,0xffa050,2,11,.42,1);
    spawnGlow(p,0xffe0b0,1,5,.2,1);
    flashLight(p,0xff9a4e,340,30);
    scorchPatch(p.x,p.z,3.4,.95);
    const distP=p.distanceTo(P.pos);
    Snd.explosion(clamp(16/(distP+7),.12,1.15),
      clamp(_v1.subVectors(p,P.pos).normalize().dot(_v2.set(Math.cos(P.yaw),0,-Math.sin(P.yaw))),-1,1));
    addShake(clamp(1.5-distP*.06,0,1.1));

    if(b)nav=buildNavigation();
    const R=B.blastRadius;
    for(const e of enemies){
      if(e.dead) continue;
      const d=e.pos.distanceTo(p);
      if(d<R&&hasLOS(p,_v1.copy(e.pos).setY(e.pos.y+1))) damageEnemy(e,lerp(190,26,d/R),"body",p,null,{blast:true});
    }
    if(distP<R&&hasLOS(p,playerChest(_v2))){
      const force=B.blastForce*(1-distP/R), v=_v1.subVectors(P.pos,p).setY(0).normalize();
      applyPlayerImpulse(v.x*force,force*.48,v.z*force);
      damagePlayer(lerp(B.blastDamage,6,distP/R),p);
    }
    for(const o of W.barrels)
      if(o!==b&&o.alive&&o.explosive&&o.pos.distanceTo(p)<B.chainRadius)
        pendingBooms.push({barrel:o,t:rand(.09,.3)});
    alertByNoise(p,60);
  }
  // Ballistics. Sweep each frame's full flight segment, including short final
  // segments. A bullet keeps the stats of the weapon which fired it.
  const rounds=[];
  function traceWorld(a,dir,far,actors=false){
    raycaster.set(a,dir); raycaster.near=.0001; raycaster.far=far;
    const hits=[];
    for(const obj of W.occluders){
      if(!obj.userData.bounds||obj.parent?.userData.moving){
        obj.geometry.computeBoundingBox();
        obj.userData.bounds=obj.geometry.boundingBox.clone().applyMatrix4(obj.matrixWorld);
      }
      const bounds=obj.userData.bounds;
      if(!raycaster.ray.intersectsBox(bounds)||bounds.distanceToPoint(a)>far) continue;
      obj.raycast(raycaster,hits);
    }
    W.groundMesh.raycast(raycaster,hits);
    if(actors) for(const e of enemies){
      if(e.dead||e.pos.distanceTo(a)>far+3) continue;
      for(const obj of e.model.hit) obj.raycast(raycaster,hits);
    }
    return hits.reduce((first,h)=>!first||h.distance<first.distance?h:first,null);
  }

  function hasLOS(a,b){
    const d=_v5.subVectors(b,a).length();
    return d<.01||!traceWorld(a,_v5.normalize(),d-.005);
  }

  function targetAssist(origin,dir){
    if(!input.touch||!input.assist) return;
    let best=Math.cos(C.controls.touchAssist*(P.ads>.5?.65:1)),aim;
    for(const e of enemies){
      if(e.dead) continue;
      const chest=e.pos.clone().setY(e.pos.y+1.35*e.def.scale-e.crouch*.34);
      const toward=chest.clone().sub(origin).normalize(),score=toward.dot(dir);
      if(score>best&&hasLOS(origin,chest)){best=score; aim=toward;}
    }
    if(aim) dir.lerp(aim,.52).normalize();
  }

  function advanceRounds(dt){
    if(!rounds.length) return;
    for(const e of enemies) if(!e.dead) e.model.root.updateMatrixWorld(true);
    let hitMark=false, head=false, kill=false;
    for(let i=rounds.length-1;i>=0;i--){
      const b=rounds[i], w=b.w;
      const displacement=b.v.clone().multiplyScalar(dt);
      displacement.y-=C.simulation.bulletGravity*dt*dt*.5;
      b.v.y-=C.simulation.bulletGravity*dt;
      const distance=Math.min(displacement.length(),w.range-b.dist);
      const dir=displacement.normalize();
      const hit=traceWorld(b.pos,dir,distance,true);
      const end=hit?hit.point:b.pos.clone().addScaledVector(dir,distance);
      if(b.draw) spawnTracer(b.visual,end,w.tracer,w.scope?.009:.006,.046);
      b.dist+=hit?hit.distance:distance;
      b.pos.copy(end); b.visual=end;
      if(!hit && b.dist<w.range-.001) continue;
      rounds.splice(i,1);
      if(!hit) continue;
      const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      const {enemy,part,barrel}=hit.object.userData;
      const fall=clamp((b.dist-w.falloffStart)/(w.falloffEnd-w.falloffStart),0,1);
      const amount=w.damage*lerp(1,w.minDamage,fall);
      if(enemy){
        G.hits++; hitMark=true;
        const critical=part==="head";
        head ||= critical;
        impactFX(end,normal,"flesh");
        if(damageEnemy(enemy,amount*(critical?w.headMult:1),part,end,normal)) kill=true;
      }else if(barrel?.explosive){
        G.hits++; hitMark=true; impactFX(end,normal,"metal");
        barrel.hp-=amount;
        if(barrel.hp<=0&&!barrel.queued){pendingBooms.push({barrel,t:.03});barrel.queued=true;}
      }else{
        impactFX(end,normal,hit.object.material.userData.kind||"dust");
        if(hit.object!==W.groundMesh) spawnDecal(end,normal,w.pellets===1?.19:.12);
      }
    }
    if(hitMark){showHitmark(head,kill);Snd.hitmark(head,kill);}
  }

  // Both grenades use the same swept collisions as the existing projectiles.
  const airborne=[],clouds=[];
  function clearThrows(){
    for(const item of airborne)item.mesh.removeFromParent();
    airborne.length=clouds.length=0;
    P.toss=0;
  }
  function toss(w){
    if(!w.mag||P.toss>0)return;
    const mesh=A.throwModel(w.id),dir=camera.getWorldDirection(new THREE.Vector3());
    const start=camera.position.clone(),offset=w.group.getWorldPosition(new THREE.Vector3()).sub(start);
    if(!traceWorld(start,offset.clone().normalize(),offset.length()))start.add(offset);
    mesh.position.copy(start);
    scene.add(mesh);
    const velocity=dir.multiplyScalar(15).addScaledVector(P.vel,.35);
    velocity.y+=3.6;
    airborne.push({mesh,velocity,life:w.id==="smoke"?1.05:1.72,smoke:w.id==="smoke"});
    w.mag--;P.toss=.52;P.fireTimer=.68;P.adsHeld=false;
    Snd.swap();refreshWeaponHUD();
  }
  function obscured(a,b){
    for(const cloud of clouds){
      const v=b.clone().sub(a);
      const t=clamp(cloud.center.clone().sub(a).dot(v)/Math.max(.0001,v.lengthSq()),0,1);
      if(v.multiplyScalar(t).add(a).distanceToSquared(cloud.center)<8.4)return true;
    }
    return false;
  }
  function updateThrows(dt){
    for(let i=airborne.length-1;i>=0;i--){
      const o=airborne[i],p=o.mesh.position,v=o.velocity;
      v.y-=15*dt;
      const step=v.clone().multiplyScalar(dt),length=step.length();
      const hit=length>.00001&&traceWorld(p,step.normalize(),length+.045);
      if(hit){
        const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
        if(n.dot(v)>0)n.negate();
        p.copy(hit.point).addScaledVector(n,.049);
        v.reflect(n).multiplyScalar(.41);
      }else p.addScaledVector(v,dt);
      o.mesh.rotation.x+=dt*v.length()*1.2;
      if((o.life-=dt)>0)continue;
      o.mesh.removeFromParent();airborne.splice(i,1);
      if(o.smoke){
        clouds.push({center:p.clone().add(new THREE.Vector3(0,1.1,0)),life:6,next:0});
        Snd.noise && Snd.ctx && Snd.noise(Snd.ctx.currentTime,1.1,{freq:1700,gain:.13,decay:.65});
      }else detonate(p.clone().add(new THREE.Vector3(0,.09,0)));
    }
    for(let i=clouds.length-1;i>=0;i--){
      const c=clouds[i];
      if((c.life-=dt)<=0){clouds.splice(i,1);continue;}
      if((c.next-=dt)>0)continue;
      c.next=.085;
      burst(dustP,c.center,null,12,3.1,1.8,2.4,[0xe5e3df,0xc2c5c4,0xbabec0],
        {grav:-.14,drag:1.2,grow:.83,alpha:.87});
    }
  }
  function fireWeapon(){
    const w=WEAPONS[P.weapon];
    if(w.melee){
      P.fireTimer=60/w.rpm; P.meleeT=.42; P.adsHeld=false;
      const origin=camera.position.clone(),dir=camera.getWorldDirection(new THREE.Vector3());
      targetAssist(origin,dir);
      const hit=traceWorld(origin,dir,w.range,true);
      Snd.shot("knife",1,0);
      if(hit){
        const normal=hit.face?hit.face.normal.clone().transformDirection(hit.object.matrixWorld):dir.clone().negate();
        const {enemy,part,barrel}=hit.object.userData;
        if(enemy){
          G.shots++;G.hits++;
          const critical=part==="head";
          impactFX(hit.point,normal,"flesh");
          const kill=damageEnemy(enemy,w.damage*(critical?w.headMult:1),part,hit.point,normal);
          showHitmark(critical,kill);Snd.hitmark(critical,kill);
        }else if(barrel?.explosive){
          impactFX(hit.point,normal,"metal");
          if((barrel.hp-=w.damage)<=0&&!barrel.queued){barrel.queued=true;pendingBooms.push({barrel,t:.03});}
        }else{
          impactFX(hit.point,normal,hit.object.material.userData.kind||"dust");
          if(hit.object!==W.groundMesh) spawnDecal(hit.point,normal,.12);
        }
      }
      alertByNoise(P.pos,w.noise);
      refreshWeaponHUD();
      return;
    }
    if(w.throwable){toss(w);return;}
    if(w.mag<=0){Snd.dryFire();P.fireTimer=.3;startReload();return;}
    w.mag--;
    P.fireTimer=60/w.rpm+(P.fireTimer<=-1/C.simulation.hz?0:P.fireTimer);
    const spread=currentSpread();
    P.spreadBloom=Math.min(B.spreadMax,P.spreadBloom+w.bloom);
    const origin=camera.position.clone(), fwd=camera.getWorldDirection(new THREE.Vector3());
    targetAssist(origin,fwd);
    const right=new THREE.Vector3().crossVectors(fwd,camera.up).normalize();
    const up=new THREE.Vector3().crossVectors(right,fwd).normalize();
    const muzzle=w.muzzle.getWorldPosition(new THREE.Vector3());
    // Check the short camera-to-barrel segment before launching near a wall.
    const offset=muzzle.clone().sub(origin),length=offset.length();
    const blocked=traceWorld(origin,offset.normalize(),length);
    const phase=rand(0,TAU);
    for(let i=0;i<w.pellets;i++){
      G.shots++;
      const a=phase+i*2.39996, r=spread*Math.sqrt((i+Math.random())/w.pellets);
      const dir=fwd.clone().addScaledVector(right,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r).normalize();
      if(blocked){
        const n=blocked.face.normal.clone().transformDirection(blocked.object.matrixWorld);
        if(i===0){impactFX(blocked.point,n,"metal");spawnDecal(blocked.point,n,.13);}
        const barrel=blocked.object.userData.barrel;
        if(barrel?.explosive&&!barrel.queued&&(barrel.hp-=w.damage)<=0){
          barrel.queued=true; pendingBooms.push({barrel,t:.03});
        }
        continue;
      }
      const visual=P.ads>.7?origin.clone().addScaledVector(fwd,.85).addScaledVector(up,-.065):muzzle;
      rounds.push({w,pos:origin.clone(),visual,v:dir.multiplyScalar(w.velocity),dist:0,draw:i%3===0});
    }
    /* muzzle blast, smoke, brass, recoil */
    w.flash.visible=true;
    w.flash.material.rotation=rand(0,TAU);
    w.flash.scale.setScalar((w.flashScale||.46)*rand(.85,1.2));
    P.flashT=.045;
    flashLight(muzzle,0xffc07a,w.scope?62:w.id==="ar"?30:48,17);
    burst(dustP,muzzle,fwd,3,2.4,.8,.07,[0x9aa0a2,0x7c8286],
      {grav:-.7,drag:2.6,spread:.24,grow:3,alpha:.32});
    ejectShell(w.eject.getWorldPosition(new THREE.Vector3()),right,up,fwd,w.shellBig);
    Snd.shot(w.id,1,0);
    if(w.bolt) Snd.bolt();
    const kickScale=P.ads>.5?B.adsScale:1;

    if(G.time-P.lastShot>B.burstReset) P.streak=0;
    P.lastShot=G.time;
    const recoil=w.recoil*kickScale*(P.crouch?B.crouchRecoil:1);
    P.rcPitch+=recoil; P.rcYaw+=w.pattern[P.streak++%w.pattern.length]*recoil;
    P.pitch=clamp(P.pitch+recoil*B.climb,-C.controls.maxPitch,C.controls.maxPitch);
    P.kickZ=Math.min(.16,P.kickZ+w.kick);
    P.kickR=Math.min(.16,P.kickR+w.kick*1.5);
    addShake(w.shake??.28);

    alertByNoise(P.pos,w.noise);
    if(!w.mag) P.autoReload=B.reloadDelay;
    refreshWeaponHUD();
  }

  function updateWeapon(dt,t){
    const w=WEAPONS[P.weapon];
    P.fireTimer=Math.max(-dt,P.fireTimer-dt);
    P.spreadBloom=damp(P.spreadBloom,0,B.spreadRecovery,dt);
    P.meleeT=Math.max(0,(P.meleeT||0)-dt);
    if(P.autoReload>0&&(P.autoReload-=dt)<=0) startReload();
    if(P.flashT>0){ P.flashT-=dt; if(P.flashT<=0) w.flash.visible=false; }

    if(P.switchTimer>0){
      P.switchTimer-=dt;
      if(P.pendingWeapon>=0&&P.switchTimer<=B.switchTime/2){
        WEAPONS[P.weapon].group.visible=false;
        P.weapon=P.pendingWeapon; P.pendingWeapon=-1;
        WEAPONS[P.weapon].group.visible=true;
        P.fireTimer=Math.max(P.fireTimer,.12);
        refreshWeaponHUD(true);
      }
    }
    if(P.reloadTimer>0){
      P.reloadTimer-=dt;
      if(P.reloadTimer<=0){
        const cur=WEAPONS[P.weapon];
        const take=Math.min(cur.magSize-cur.mag,cur.ammo);
        cur.mag+=take; cur.ammo-=take;
        refreshWeaponHUD(true);
      }
    }
    const cur=WEAPONS[P.weapon];

    if(input.firePressed) P.trigger=B.triggerBuffer;
    if(!P.mantle&&P.switchTimer<=0&&P.reloadTimer<=0&&P.fireTimer<=.00001&&
      (P.trigger>0||(input.fire&&cur.auto))){fireWeapon();P.trigger=0;}
    P.trigger=Math.max(0,P.trigger-dt);
    input.firePressed=false;

    if(P.toss>0){
      P.toss=Math.max(0,P.toss-dt);
      if(!P.toss&&cur.throwable&&!cur.mag)switchWeapon(0);
    }
    const wantAds=!cur.throwable&&!cur.melee&&P.adsHeld&&P.reloadTimer<=0&&P.switchTimer<=0&&!P.sprinting;
    P.ads=damp(P.ads,wantAds?1:0,cur.scope?8.5:12,dt);
    if(P.ads<.003) P.ads=0; if(P.ads>.997) P.ads=1;

    V.poseWeapon(P,dt,t,currentSpread());
  }

  // Wave director. Endless mode extends the final row with a bounded active squad.
  const director=C.director;
  function waveComposition(n){
    const row=C.waves[Math.min(n,G.totalWaves)-1],extra=Math.max(0,n-G.totalWaves);
    const total=Math.min(director.maxEndlessSize,Math.round((row.total+extra*director.extraPerWave)*DIFFS[G.diff].count));
    const wardens=Math.min(total,(row.warden||0)+(extra>0&&n%2===0?1:0));
    const queue=Array.from({length:total},(_,i)=>
      i<wardens?"warden":i<wardens+row.heavy?"heavy":i<wardens+row.heavy+row.rusher?"rusher":"rifleman");
    for(let i=queue.length-1;i>0;i--){
      const j=randi(0,i);
      [queue[i],queue[j]]=[queue[j],queue[i]];
    }
    return queue;
  }

  function startWave(n){
    G.wave=n; G.waveKills=0;
    G.spawnQueue=waveComposition(n);
    G.waveSize=G.spawnQueue.length;
    G.spawnTimer=rand(...director.spawnGap); G.intermission=0;
    const opening=Math.min(director.opening,director.maxActive,G.spawnQueue.length);
    for(let i=0;i<opening;i++) spawnEnemy(G.spawnQueue.shift());

    const l=text();
    banner(n===1?l.contact:n===G.totalWaves&&!G.endless?l.final:l.wave+" "+n,
           l.mapNames[G.map]+"  ·  "+l.left+" "+G.waveSize);
    Snd.horn();
    updateScoreHUD();
  }

  function updateWaves(dt){
    const alive=enemies.filter(e=>!e.dead).length;
    if(G.spawnQueue.length&&alive<director.maxActive){
      G.spawnTimer-=dt;
      if(G.spawnTimer<=0){ G.spawnTimer=rand(...director.spawnGap); spawnEnemy(G.spawnQueue.shift()); }
    }
    for(let i=enemies.length-1;i>=0;i--)
      if(enemies[i].dead&&enemies[i].deathT>4.8){ release(enemies[i].model.root); enemies.splice(i,1); }
    for(let i=pendingBooms.length-1;i>=0;i--){
      pendingBooms[i].t-=dt;
      if(pendingBooms[i].t<=0){ explodeBarrel(pendingBooms[i].barrel); pendingBooms.splice(i,1); }
    }
    if(G.state!=="playing"||P.dead) return;
    if(!G.spawnQueue.length&&alive===0){
      if(G.intermission<=0){

        const bonus=Math.round((score.wave+G.wave*score.perWave)*DIFFS[G.diff].score);
        G.score+=bonus;
        if(G.wave>=G.totalWaves&&!G.endless){
          G.score+=Math.round(score.victory*DIFFS[G.diff].score+P.hp*score.perHp);
          endGame(true);return;
        }
        G.intermission=director.intermission;
        banner(text().clear,text().wave+" "+G.wave+" · +"+bonus+" · "+text().resupply);
        Snd.sting(true);
        resupply(C.supplies.betweenWaves);
      }else if((G.intermission-=dt)<=0) startWave(G.wave+1);
    }
  }

  function resupply(items){
    P.hp=Math.min(stats.health,P.hp+items.hp);
    P.armor=Math.min(stats.maxArmor,P.armor+(items.armor||0));
    addAmmo(items.ammo);
    refreshWeaponHUD(true); updateScoreHUD();
  }

  function resetPlayer(){
    const s=W.def.spawn;
    P.pos.set(s[0],0,s[1]); P.yaw=s[2]; P.pitch=0;
    P.vel.set(0,0,0); P.vy=0; P.hp=stats.health; P.armor=stats.armor; P.dead=false;
    P.grounded=true; P.crouch=false; P.crouchToggle=false; P.ads=0; P.adsHeld=false;
    P.kickZ=0; P.kickR=0; P.reloadTimer=0; P.switchTimer=0; P.pendingWeapon=-1;
    P.lastDamage=-9; P.fireTimer=0; P.spreadBloom=0;
    WEAPONS.forEach((w,i)=>{ w.mag=w.magSize; w.ammo=w.reserve; w.group.visible=i===0; w.flash.visible=false; });
    P.weapon=0;
    input.fire=false; input.keys={};
    camera.fov=C.controls.hipFov; camera.updateProjectionMatrix();
    camera.position.set(P.pos.x,PM.eye,P.pos.z);
    camera.rotation.set(0,P.yaw,0);
  }

  function clearSession(){
    clearEnemies();clearThrows();pendingBooms.length=rounds.length=0;
    nav=null;G.spawnQueue=[];V.resetFX();
  }
  function deploy(map,difficulty){
    clearSession();
    Object.assign(G,{map,diff:difficulty,score:0,kills:0,headshots:0,shots:0,hits:0,time:0,wave:0,
      endless:false,intermission:0,shake:0,dmgFlash:0,hitmarkT:0,dmgDirT:0,started:true});
    V.buildMap(C.maps[map]);
    resetPlayer(); resetPlayerPhysics(); hurtT=-1;
    Object.assign(P,{eye:PM.eye,landDip:0,autoReload:0,streak:0,trigger:0,lastShot:-10,
                     bobPhase:0,bobAmp:0,swayX:0,swayY:0,meleeT:0,flashT:0,stepAcc:0});
    // GLB maps provide geometry-derived points; procedural sectors keep the
    // original jittered grid, scaled to the sector bounds.
    const presetWaypoints=W.waypoints.length>0,presetCovers=W.covers.length>0;
    if(!presetWaypoints){
      W.waypoints=[];
      const R=mulberry(C.simulation.navigationSeed),limit=W.bounds-5;
      for(let x=-limit;x<=limit;x+=8) for(let z=-limit;z<=limit;z+=8){
        const px=x+(R()-.5)*3, pz=z+(R()-.5)*3;
        if(isClear(px,pz,1.1)) W.waypoints.push(new THREE.Vector3(px,0,pz));
      }
    }
    if(!presetCovers) W.covers=[];
    for(const c of presetCovers?[]:W.colliders){
      const w=c.maxX-c.minX, d=c.maxZ-c.minZ;
      if(c.dead||c.top<.95||c.bottom>.5||(w<2.2&&d<2.2)||w>24||d>24) continue;
      const cx=(c.minX+c.maxX)/2, cz=(c.minZ+c.maxZ)/2;
      [[cx,c.minZ-1.15,0,-1],[cx,c.maxZ+1.15,0,1],[c.minX-1.15,cz,-1,0],[c.maxX+1.15,cz,1,0]]
        .forEach(([px,pz,nx,nz])=>{ if(isClear(px,pz,.55))
          W.covers.push({pos:new THREE.Vector3(px,0,pz),nx,nz}); });
    }

    nav=buildNavigation(true);
    G.state="playing"; V.rig.visible=true;
    V.poseWeapon(P,0,0,currentSpread());
    startWave(1);
    refreshWeaponHUD(true);
  }

  function endless(){
    G.endless=true; G.state="playing"; G.intermission=0;
    resupply(C.supplies.endless);
    startWave(G.wave+1);
  }

  function tick(dt){
    if(G.state!=="playing") return;
    G.time+=dt;
    updatePlayer(dt,G.time);
    if(P.dead) return;
    updateWeapon(dt,G.time);
    advanceRounds(dt);
    updateThrows(dt);
    if(P.dead)return;
    for(const e of enemies){
      updateEnemy(e,dt,G.time);
      if(P.dead) return;
    }
    for(let i=W.pickups.length-1;i>=0;i--){
      const p=W.pickups[i];
      if(p.ready) continue;
      if(p.once){release(p.group);W.pickups.splice(i,1);}
      else if((p.timer-=dt)<=0){p.ready=true;p.group.visible=true;}
    }
    updateWaves(dt);
  }
  return {P,G,input,enemies,WEAPONS,tick,deploy,endless,startReload,switchWeapon,groundHeightAt,clearEnemies,clearSession,
          W,traceWorld,spawnEnemy,waveComposition,damageEnemy};
}
