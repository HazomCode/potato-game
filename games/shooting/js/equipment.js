// GLB equipment for BLACKLINE V1.
//
// Essential models load during deploy. The rest of the arsenal is lazy: a
// placeholder viewmodel is registered immediately, the optimized model is
// fetched on first equip (and warmed sequentially while idle), then attached
// without rebuilding the HUD or weapon state.
import {THREE as T} from "./assets.js?v=patrol-20261219";
import {loadSurfaces,applySurfaces,loadTerrain} from "./surfaces.js?v=patrol-20261219";
import {parseOptimizedModel,V1_VERSION} from "./v1-loader.js?v=patrol-20261219";
import {prepareGlbMap,installGlbMap} from "./map-v1.js?v=patrol-20261219";

import {rigSoldier} from "./npc-rig.js?v=npc1";
import {disposeMaterials} from "./model-assets.js?v=patrol-20261219";
export {V1_VERSION};
const legacyShared=new Set(["m4","ak","drum","tt","operator"]);
const files=new Map(), bank={};
let sharedFinish, clothRef;
const pendingWeapons=new Map();

export function loadModel(id,onProgress){
  if(!files.has(id)){
    const request=parseOptimizedModel(id,onProgress).then(scene=>{
      if(legacyShared.has(id)){
        const unused=new Set();
        scene.traverse(m=>{
          if(!m.isMesh)return;
          sharedFinish??=m.material;
          if(m.material!==sharedFinish)unused.add(m.material);
          m.material=sharedFinish;
        });
        disposeMaterials(unused);
      }
      bank[id]=scene;
      return scene;
    }).catch(error=>{ files.delete(id); throw error; });
    files.set(id,request);
  }
  return files.get(id);
}

const DOWN=new T.Vector3(0,-1,0);
function armMesh(group,mat,start,end,r1,r2=r1){
  const a=new T.Vector3(...start),b=new T.Vector3(...end),dir=b.clone().sub(a);
  const piece=new T.Mesh(new T.CylinderGeometry(r1,r2,dir.length(),14),mat);
  piece.position.lerpVectors(a,b,.5);
  piece.quaternion.setFromUnitVectors(DOWN,dir.normalize());
  group.add(piece);
  return piece;
}

// A wrapped glove and a tapered, cuffed sleeve in view space.
function grip(g,x,y,z,left,cloth){
  const hand=new T.Group();hand.position.set(x,y,z);g.add(hand);
  const side=left?-1:1;
  const pad=(x,y,z,w,h,d,mat)=>{
    const mesh=new T.Mesh(cloth.unit,mat);
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
    hand.add(mesh);return mesh;
  };
  const {fabric,leather,dark}=cloth;
  pad(side*.025,0,.003,.035,.052,.053,leather);
  pad(side*.048,.002,.013,.018,.041,.039,dark);
  for(let i=0;i<4;i++){
    const dy=.028-i*.019;
    pad(.004*side,dy,-.036,.042-i*.001,.012,.014,leather).rotation.y=side*.16;
    pad(side*.043,dy,-.022,.015,.013,.018,dark);
    pad(-.028*side,dy,-.015,.013,.011,.023,leather).rotation.y=side*.35;
  }
  pad(-side*.027,.034,.019,.015,.015,.042,leather).rotation.x=.6;
  const a=[side*.035,-.018,.034],b=[side*(left?.24:.22),left?-.3:-.23,left?.6:.38];
  const point=t=>a.map((v,i)=>v+(b[i]-v)*t);
  armMesh(hand,fabric,a,b,.041,.083);
  armMesh(hand,dark,point(.008),point(.11),.046,.05);
  armMesh(hand,leather,point(.09),point(.13),.051,.051);
  for(const t of [.21,.31,.47,.59]){
    const r=.044+t*.042;
    armMesh(hand,fabric,point(t),point(t+.03),r+.002,r);
  }
  return hand;
}

function viewModel(spec,source,cloth){
  const g=new T.Group(),prop=source.clone();
  const scale=spec.viewScale||1;
  g.add(prop);
  prop.scale.setScalar(scale);
  if(spec.viewOffset) prop.position.set(...spec.viewOffset);
  if(spec.throwable){
    prop.rotation.set(...(spec.viewRotation||[0,-.23,0]));
    grip(g,.016,-.037,0,false,cloth);
    return g;
  }
  prop.rotation.set(...(spec.viewRotation||[0,Math.PI/2,0]));
  for(const name of spec.hideNodes||[]){
    const node=prop.getObjectByName(name);if(node)node.visible=false;
  }
  for(const [name,offset] of Object.entries(spec.nodeOffsets||{})){
    const node=prop.getObjectByName(name);
    if(node)node.position.add(new T.Vector3(...offset));
  }
  const magazine=prop.getObjectByName("Magazine"),slide=prop.getObjectByName("Slide");
  const hand=spec.hand||[.12,-.07];
  const [gripZ,gripY,supportZ,supportY]=hand;
  const gripScale=spec.id==="psg1"?1:scale;
  grip(g,.006,gripY*gripScale,gripZ*gripScale,false,cloth);
  if(supportZ!=null) grip(g,-.014,supportY*gripScale,supportZ*gripScale,true,cloth);
  const rest=magazine?.position.y, slideRest=slide?.position.x;
  g.userData.pose=(reload,shot)=>{
    if(magazine) magazine.position.y=rest-(.27/Math.max(scale,.01))*reload;
    if(slide) slide.position.x=slideRest-shot*(.028/Math.max(scale,.01));
  };
  return g;
}

function lazyViewModel(spec,fallback){
  const group=new T.Group();
  const placeholder=fallback();
  group.add(placeholder);
  group.userData.loading=true;
  const ensure=()=>{
    if(group.userData.ready) return Promise.resolve(group);
    if(!pendingWeapons.has(spec.id)){
      const request=loadModel(spec.model).then(source=>{
        const built=viewModel(spec,source,clothRef);
        group.remove(placeholder);
        while(built.children.length) group.add(built.children[0]);
        group.userData.pose=built.userData.pose;
        group.userData.ready=true;
        group.userData.loading=false;
        return group;
      }).catch(error=>{
        console.warn("BLACKLINE weapon model unavailable",spec.id,error);
        group.userData.loading=false;
        group.userData.failed=true;
        return group;
      });
      pendingWeapons.set(spec.id,request);
    }
    return pendingWeapons.get(spec.id);
  };
  group.userData.ensure=ensure;
  return group;
}

function cloneFinishes(prop,mats){
  const finishes=new Map();
  prop.traverse(m=>{
    if(!m.isMesh)return;
    if(!finishes.has(m.material))finishes.set(m.material,m.material.clone());
    m.material=finishes.get(m.material);m.receiveShadow=true;
  });
  mats.push(...finishes.values());
}

function soldier(type,flashTexture,hitGeo,hitMaterial,weapons){
  const root=bank.operator.clone(), get=name=>root.getObjectByName(name);
  const body=get("Body"),torso=get("Torso"),headG=get("Head"),legs=[],arms=[],hit=[],mats=[];
  const heavy=type==="heavy",rusher=type==="rusher",warden=type==="warden";
  const tint=warden?0x59636e:heavy?0x8d9dac:rusher?0xffad77:0xffffff;
  const elite=warden&&bank.blacksquad&&bank.bullpup?bank.blacksquad:null;
  if(elite){
    const pieces=[];
    body.traverse(m=>{if(m.isMesh)pieces.push(m);});
    for(const piece of pieces)piece.removeFromParent();
  }else{
    const uniform=body.getObjectByProperty("isMesh",true).material.clone();
    uniform.color.setHex(tint);mats.push(uniform);
    body.traverse(m=>{
      if(!m.isMesh)return;
      m.material=uniform;
      m.castShadow=m.receiveShadow=true;
    });
  }
  function volume(joint,x,y,z,w,h,d,part="body"){
    const proxy=new T.Mesh(hitGeo,hitMaterial);
    proxy.position.set(x,y,z);proxy.scale.set(w,h,d);proxy.userData.part=part;
    proxy.visible=false;joint.add(proxy);hit.push(proxy);
  }
  volume(body,0,1,0,.39,.25,.26);
  volume(torso,0,.23,.013,.44,.45,.35);
  volume(headG,0,elite?.114:.154,.005,elite?.27:.25,elite?.37:.305,.27,"head");
  for(const [suffix,side] of [["L",-1],["R",1]]){
    const hip=get("Hip"+suffix),shin=get("Shin"+suffix);
    const sh=get("Shoulder"+suffix),el=get("Elbow"+suffix),hand=get("Hand"+suffix);
    hip.rotation.z=side*.075;
    volume(hip,0,-.2,0,.19,.45,.22);volume(shin,0,-.244,.01,.17,.54,.21);
    volume(sh,0,-.12,0,.155,.36,.16);volume(el,0,-.135,0,.12,.31,.12);
    legs.push({hip,shin});
    volume(hand,0,-.07,0,.115,.16,.115);
    arms.push({sh,el,hand,side});
  }
  const gun=new T.Group(),id=heavy?"drum":rusher?"m4":warden&&bank.bullpup?"bullpup":"ak",prop=bank[id].clone();
  cloneFinishes(prop,mats);
  prop.rotation.y=id==="bullpup"?0:-Math.PI/2;
  prop.scale.setScalar(id==="bullpup"?.82:.86);
  gun.add(prop);gun.position.set(.088,.31,.355);torso.add(gun);
  const muzzle=new T.Object3D();muzzle.position.set(0,id==="bullpup"?.065:heavy?.008:0,id==="bullpup"?.32:heavy?.39:.418);gun.add(muzzle);
  const flash=new T.Sprite(new T.SpriteMaterial({map:flashTexture,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  flash.position.copy(muzzle.position);flash.visible=false;gun.add(flash);
  return rigSoldier({root,body,torso,headG,legs,arms,gun,muzzle,flash,hit,mats},weapons[id],elite);
}

export async function installEquipment(A,C,onProgress){
  const surfaces=loadSurfaces(), terrain=loadTerrain(A);
  const essential=["m4","operator","ak","drum","bullpup","blacksquad"];
  let done=0;
  const results=await Promise.allSettled(essential.map(id=>loadModel(id).then(model=>{
    done++;onProgress?.(done/essential.length,id);
    return model;
  })));
  results.forEach((result,i)=>{
    if(result.status==="rejected") console.warn("BLACKLINE model unavailable",essential[i],result.reason);
  });

  const material=(color,roughness)=>new T.MeshStandardMaterial({color,roughness,map:A.TEX.fabric.map});
  clothRef={unit:new T.SphereGeometry(1,14,10),fabric:material(0x756848,.92),
    leather:material(0x484633,.78),dark:material(0x24241f,.72)};
  applySurfaces(A,clothRef,await surfaces);
  await terrain;

  const lazyGroups=new Map(), rifle=A.models.ar;
  const grenade=new T.Mesh(A.cached("grenade-fallback",()=>new T.CylinderGeometry(.037,.037,.12,12)),A.M.oliveBarrel);
  const blade=new T.Mesh(A.cached("knife-fallback",()=>new T.BoxGeometry(.012,.035,.26)),A.M.metal);
  let fallbackRifle;
  const backup=spec=>spec.throwable?grenade.clone():spec.melee?blade.clone():(fallbackRifle??=rifle()).clone();

  C.weapons.forEach(spec=>{
    if(!spec.model) return;
    if(spec.id==="ar"&&!bank.m4){
      Object.assign(spec,{short:"MK-7",model:null,muzzleZ:-.74,sightY:.128});
      for(const l of Object.values(C.strings)) l.weapons[0]=l.weapons[0].replace("M4","MK-7");
      return;
    }
    A.models[spec.id]=()=>{
      if(bank[spec.model]) return viewModel(spec,bank[spec.model],clothRef);
      const group=lazyViewModel(spec,()=>backup(spec));
      lazyGroups.set(spec.id,group);
      return group;
    };
  });
  A.ensureWeapon=id=>{
    const spec=C.weapons.find(w=>w.id===id);
    if(!spec?.model||bank[spec.model]) return Promise.resolve(true);
    const group=lazyGroups.get(id);
    if(group?.userData.ensure) return group.userData.ensure();
    return loadModel(spec.model).then(()=>true).catch(()=>false);
  };
  A.preloadArsenal=()=>{
    const queue=C.weapons.filter(w=>w.model&&!bank[w.model]).map(w=>w.id);
    const next=()=>{
      const id=queue.shift();
      if(!id) return;
      A.ensureWeapon(id).finally(()=>setTimeout(next,350));
    };
    setTimeout(next,1200);
  };
  A.throwModel=id=>{
    if(bank[id]) return bank[id].clone();
    const group=new T.Group();group.add(grenade.clone());
    loadModel(id).then(source=>group.clear().add(source.clone())).catch(error=>console.warn(error));
    return group;
  };

  // Selected GLB maps only: prepare downloads/parses one map; layout installs it.
  A.prepareMap=(def,progress)=>prepareGlbMap(def,progress);
  for(const def of C.maps){
    if(def.glb) A.layouts[def.id]=()=>installGlbMap(A,def);
  }

  const weapons=Object.fromEntries(C.weapons.map(w=>[w.id==="ar"?"m4":w.id,w]));
  if(bank.operator&&bank.ak&&bank.m4&&bank.drum){
    const geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
    const dispose=A.release,resources=new WeakMap();
    A.buildSoldier=type=>{
      const m=soldier(type,A.TEX.flash,geo,mat,weapons);
      const owned=[...m.mats,m.flash.material];
      if(m.skeleton)owned.push(m.skeleton);
      resources.set(m.root,owned);
      return m;
    };
    A.release=group=>{
      const local=resources.get(group);
      if(!local){dispose(group);return;}
      group.removeFromParent();
      for(const m of local) m.dispose();
      resources.delete(group);
    };
  }else{
    const procedural=A.buildSoldier;
    A.buildSoldier=type=>rigSoldier(procedural(type),weapons[type==="heavy"?"drum":type==="rusher"?"m4":"ak"]);
  }
}
