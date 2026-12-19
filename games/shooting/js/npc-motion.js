// Metres, seconds and local +Z forward. The feet follow actual displacement.
// A separate upper-body pose drives the wrists, including while strafing.
import {THREE as T,clamp,damp,lerp,angDiff} from "./assets.js?v=patrol-20261219";

const down=new T.Vector3(0,-1,0),dir=new T.Vector3(),bend=new T.Vector3();
const elbow=new T.Vector3(),inverse=new T.Quaternion(),rotation=new T.Quaternion();
const wrist=new T.Vector3(),support=new T.Vector3(),hold=new T.Vector3();
const shape=new T.Euler(),smooth=T.MathUtils.smoothstep;

export function readyWeapon(e){
  e.rounds=e.model.capacity;
  e.reloadLeft=0;e.recoil=0;e.hitAge=1;
}

export function recordNpcShot(e){
  // Called only after visibility and friendly-fire checks have succeeded.
  e.recoil=1;
  if(--e.rounds===0){
    e.reloadLeft=e.model.reloadSeconds;
    e.burstLeft=e.burst=0;
  }
}

export function tickWeapon(e,dt,player,sound){
  e.recoil*=Math.exp(-dt*19);
  e.hitAge+=dt;
  if(e.reloadLeft<=0)return;
  const duration=e.model.reloadSeconds,elapsed=duration-e.reloadLeft;
  e.reloadLeft=Math.max(0,e.reloadLeft-dt);
  if(!e.reloadLeft)e.rounds=e.model.capacity;
  // Emit each sound when its pose is reached. No queued callbacks survive
  // death, pause, or a map change.
  if(!sound.ctx)return;
  const dx=e.pos.x-player.pos.x,dz=e.pos.z-player.pos.z,d=Math.hypot(dx,dz);
  if(d>28)return;
  const pan=clamp((dx*Math.cos(player.yaw)-dz*Math.sin(player.yaw))/Math.max(d,1),-1,1);
  for(const [fraction,freq] of reloadCues){
    if(elapsed<fraction*duration&&elapsed+dt>=fraction*duration)
      sound.noise(sound.ctx.currentTime,.105,{type:"bandpass",freq,q:3,gain:.55/(1+d*.14),decay:.064,pan});
  }
}
const reloadCues=[[.19,1660],[.38,780],[.69,1130],[.83,2400]];

export function hitReaction(e,part,point){
  e.hitAge=0;e.hitPart=part;
  const dx=point.x-e.pos.x,dz=point.z-e.pos.z;
  e.hitSide=dx*Math.cos(e.yaw)-dz*Math.sin(e.yaw)<0?-1:1;
  if(e.hp<=0){
    e.reloadLeft=e.recoil=0;
    e.model.flash.visible=false;
    if(e.model.magazine)e.model.magazine.position.set(0,0,0);
  }
}

// Two-link IK in spine coordinates. Counter-rotate the hand so the muzzle
// follows the desired pitch and yaw even when the elbow bends.
function reach(arm,target,orientation){
  const {sh,el,hand,side,upper,lower}=arm;
  dir.subVectors(target,sh.position);
  const d=clamp(dir.length(),Math.abs(upper-lower)+.001,upper+lower-.0001);
  dir.normalize();
  bend.set(side*.82,-1,-.34);
  bend.addScaledVector(dir,-bend.dot(dir)).normalize();
  const along=(upper*upper-lower*lower+d*d)/(2*d);
  elbow.copy(dir).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
  dir.multiplyScalar(d).sub(elbow).normalize();
  sh.quaternion.setFromUnitVectors(down,elbow.normalize());
  dir.applyQuaternion(inverse.copy(sh.quaternion).invert());
  el.quaternion.setFromUnitVectors(down,dir);
  hand.quaternion.multiplyQuaternions(sh.quaternion,el.quaternion).invert().multiply(orientation);
}

function locomotion(e,dt){
  const m=e.model,prev=e.footOrigin??=e.pos.clone();
  const dx=e.pos.x-prev.x,dz=e.pos.z-prev.z,dy=e.pos.y-prev.y;
  prev.copy(e.pos);
  const distance=Math.hypot(dx,dz),travel=Math.min(distance,dt*9);
  const speed=e.gaitSpeed=damp(e.gaitSpeed||0,dt?travel/dt:0,15,dt);
  const turn=angDiff(e.yaw,e.prevYaw??e.yaw);
  e.prevYaw=e.yaw;
  e.turn=damp(e.turn||0,dt?clamp(turn/dt,-4,4):0,11,dt);
  const f=Math.sin(e.yaw),r=Math.cos(e.yaw),den=Math.max(.00001,distance);
  e.strafe=damp(e.strafe||0,(dx*r-dz*f)/den,16,dt);
  e.forward=damp(e.forward||0,(dx*f+dz*r)/den,16,dt);
  e.climb=damp(e.climb||0,dt?clamp(Math.abs(dy)/dt,0,1):0,11,dt);
  const walk=smooth(speed,.02,1.35),run=smooth(speed,2.6,4.5);
  const pivot=(1-walk)*Math.abs(e.turn)*.2;
  e.phase+=travel*lerp(4.1,2.8,run)+Math.abs(turn)*2.6*(1-walk);
  const stride=Math.sin(e.phase),lift=Math.cos(e.phase);
  e.locomotion=e.crouch>.5?"crouch":Math.abs(e.strafe)>.6&&walk>.3?"strafe":
    run>.3?"run":walk>.1?"walk":pivot>.09?"turn":"idle";
  m.root.rotation.y=e.yaw;
  const drop=.34*e.crouch+walk*(.035+.055*stride*stride)+.018*pivot;
  m.body.position.set(.024*stride*walk,.986-drop,-.105*e.crouch);
  m.body.rotation.set(0,0,0);
  for(let i=0;i<2;i++){
    const {hip,shin}=m.legs[i],side=i?1:-1;
    const swing=Math.max(0,lift*side);
    const dz=side*stride*walk*e.forward*(.29+.115*run)+.11*e.crouch+side*.045;
    const dx=side*.053+side*stride*walk*e.strafe*.215;
    const up=swing*swing*(walk*(.105+.17*run+.14*e.climb)+pivot*.105);
    // With the boot built into the shin, the toe is the lowest point
    // when the knee bends. Shorten the reach to keep it on the floor.
    const height=Math.max(.24,m.body.position.y-up-.047*e.crouch);
    const length=clamp(Math.hypot(dx,dz,height),.25,.989);
    const knee=Math.acos(clamp((length*length-.45**2-.54**2)/(2*.45*.54),-1,1));
    hip.rotation.set(-Math.atan2(dz,height)-Math.atan2(.54*Math.sin(knee),.45+.54*Math.cos(knee)),
      e.turn*.043*(1-swing),Math.atan2(dx,height),"ZXY");
    shin.rotation.x=knee;
  }
  return stride*walk;
}

function upperBody(e,time,sway){
  const m=e.model,aim=e.aim;
  const p=e.reloadLeft>0?1-e.reloadLeft/m.reloadSeconds:0;
  const change=smooth(p,.04,.24)*(1-smooth(p,.76,1));
  const reachMag=smooth(p,.04,.18)*(1-smooth(p,.75,.94));
  const removal=smooth(p,.19,.39)*(1-smooth(p,.51,.69));
  const kick=e.recoil,flinch=Math.sin(Math.min(1,e.hitAge/.26)*Math.PI)*Math.exp(-e.hitAge*5);
  const head=e.hitPart==="head",side=e.hitSide||1;
  const breathe=Math.sin(time*2.35+e.phase*.23)*(1-.7*aim);
  const scan=Math.sin(time*.93+e.phase*.07)*(1-aim);
  const lean=.12*e.crouch+.034*Math.min(4,e.gaitSpeed);
  const twist=-.21*aim+.08*sway+.064*scan+.035*e.turn+side*flinch*(head ? .08 : .42);
  m.torso.rotation.set(lean+.016*breathe-.10*kick-(head ? .16 : .38)*flinch,
    twist,.038*sway+.05*e.strafe-side*flinch*.18,"YXZ");
  m.torso.position.y=.13+.007*breathe;
  m.headG.rotation.set(-lean*.55+e.elevation*.65+.2*change-(head ? .72 : .12)*flinch,
    .34*scan-twist*.82+side*flinch*(head ? .4 : .06),-side*flinch*(head ? .37 : .08));
  const pitch=lerp(lerp(.56,0,aim),-.19,change)+e.elevation-kick*.15+.015*breathe;
  shape.set(pitch,-.18*change+.037*scan,-.54*change-.04*e.strafe,"YXZ");
  rotation.copy(m.torso.quaternion).invert().multiply(inverse.setFromEuler(shape));
  hold.set(.1-.035*aim-.075*change,.205+.29*aim+.075*change+.013*breathe,
    .358+.018*aim+.021*change-.052*kick);
  wrist.copy(m.wristOffset).applyQuaternion(rotation).add(hold);
  reach(m.arms[1],wrist,rotation);
  if(m.magazine){
    m.magazine.position.set(-.045*removal,-.18*removal,-.09*removal);
    support.copy(m.magCenter).add(m.magazine.position);
    support.x-=.025;support.y+=.06;
    support.lerp(m.support,1-reachMag);
  }else support.copy(m.support);
  support.applyQuaternion(rotation).add(hold);
  reach(m.arms[0],support,rotation);
  e.upperAction=e.hitAge<.23?"hit":kick>.11?"fire":e.reloadLeft>0?"reload":aim>.7?"aim":"ready";
}

function fall(e,dt){
  const m=e.model,head=e.hitPart==="head";
  e.deathT+=dt;
  const t=e.deathT,drop=smooth(t,0,head ? .58 : .88),kneel=head?0:smooth(t,0,.33)*(1-smooth(t,.36,.87));
  const pitch=(head?-1:1)*Math.PI*.5*(head?drop:smooth(t,.19,.88));
  const blend=1-Math.exp(-dt*11);
  e.upperAction="death";
  const base=e.fallStart??=m.body.position.y;
  m.body.position.y=.205+(base-.205)*Math.cos(pitch)-kneel*(base-.565);
  m.body.rotation.set(pitch,0,(e.deathRoll??.15)*drop*(1-.76*drop),"ZXY");
  m.torso.rotation.set(.43*kneel-.14*Math.sin(drop*Math.PI),.16*drop,0);
  m.headG.rotation.x=head?-.56*Math.sin(drop*Math.PI):.41*kneel;
  for(let i=0;i<2;i++){
    const {hip,shin}=m.legs[i],{sh,el}=m.arms[i];
    hip.rotation.x=lerp(hip.rotation.x,-kneel*.98+.08*(i?1:-1),blend);
    hip.rotation.z=lerp(hip.rotation.z,(i?1:-1)*.21,blend);
    shin.rotation.x=lerp(shin.rotation.x,1.82*kneel+.06,blend);
    sh.rotation.x=lerp(sh.rotation.x,head ? .22 : .05,blend);
    sh.rotation.y=lerp(sh.rotation.y,0,blend);
    el.rotation.y=lerp(el.rotation.y,0,blend);
    sh.rotation.z=lerp(sh.rotation.z,(i?1:-1)*(head?1.06:.65),blend);
    el.rotation.x=lerp(el.rotation.x,-.28,blend);
    el.rotation.z=lerp(el.rotation.z,0,blend);
    // Let the rifle settle alongside the body, parallel to the ground.
    const hand=m.arms[i].hand;
    if(i===1){
      rotation.copy(m.torso.quaternion).multiply(sh.quaternion).multiply(el.quaternion).invert();
      shape.set(0,Math.PI/2,head?-.42:.32,"YXZ");
      hand.quaternion.slerp(rotation.multiply(inverse.setFromEuler(shape)),blend);
    }else hand.quaternion.slerp(rotation.identity(),blend);
  }
  if(t>3.4){
    const opacity=clamp(1-(t-3.4)/1.1,0,1);
    for(const mt of m.mats){mt.transparent=true;mt.opacity=opacity;}
    m.body.position.y-=(1-opacity)*.35;
  }
}

export function animateSoldier(e,dt,time,wantAim,wantCrouch){
  if(e.rounds===undefined)readyWeapon(e);
  const m=e.model;
  if(e.dead)e.flashT=Math.max(0,e.flashT-dt*6);
  for(const mt of m.mats)if(mt.emissive&&mt!==m.mats[9])
    mt.emissive.setRGB(e.flashT*.55,e.flashT*.1,e.flashT*.07);
  if(e.dead){fall(e,dt);return;}
  e.aim=damp(e.aim,e.reloadLeft>0?0:wantAim,9,dt);
  e.crouch=damp(e.crouch,wantCrouch,8,dt);
  const sway=locomotion(e,dt);
  const target=e.friend?e.target:e.opponent;
  let pitch=0;
  if(target&&!target.dead){
    const dy=e.pos.y+(1.56-e.crouch*.34)*e.def.scale-target.pos.y-
      (target.model?(1.34-target.crouch*.34)*target.def.scale:target.eye-.32);
    pitch=Math.atan2(dy,Math.max(1,Math.hypot(target.pos.x-e.pos.x,target.pos.z-e.pos.z)));
  }
  e.elevation=damp(e.elevation||0,clamp(pitch,-.62,.62)*e.aim,12,dt);
  upperBody(e,time,sway);
}
