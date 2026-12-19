// GLBs are self-contained. Geometry and maps are shared across all waves.
import {THREE as T} from "./assets.js";
import {loadSurfaces,applySurfaces} from "./surfaces.js";

const ids=["m4","ak","drum","tt","smoke","frag","operator"];
const files=new Map();
let sharedFinish;
export function loadModel(id){
  if(!files.has(id)){
    const url=new URL("../models/"+id+".glb?v=pbr1",import.meta.url);
    const request=new T.GLTFLoader().loadAsync(url.href).then(({scene})=>{
      // All models except the labeled grenades use identical embedded atlases.
      // Keep one copy of those textures resident on the GPU.
      const shared=id!=="smoke"&&id!=="frag";
      scene.traverse(m=>{
        if(!m.isMesh)return;
        if(shared){
          if(sharedFinish){m.material=sharedFinish;return;}
          sharedFinish=m.material;
        }
        m.material.metalness=.71;
        m.material.envMapIntensity=1.25;
        m.material.map.anisotropy=4;
      });
      return scene;
    }).catch(error=>{ files.delete(id);throw error; });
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
  const g=new T.Group(),prop=source.clone(),id=spec.id;
  const scale=spec.viewScale;
  g.add(prop);
  prop.scale.setScalar(scale);
  if(spec.throwable){
    prop.rotation.y=-.23;
    grip(g,.016,-.037,0,false,cloth);
    return g;
  }
  prop.rotation.y=Math.PI/2;
  const magazine=prop.getObjectByName("Magazine"),slide=prop.getObjectByName("Slide");
  const [gripZ,gripY,supportZ,supportY]=spec.hand;
  grip(g,.006,gripY*scale,gripZ*scale,false,cloth);
  if(supportZ!=null)grip(g,-.014,supportY*scale,supportZ*scale,true,cloth);
  const rest=magazine?.position.y;
  g.userData.pose=(reload,shot)=>{
    if(magazine)magazine.position.y=rest-.27*reload;
    if(slide)slide.position.x=-shot*.028;
  };
  return g;
}

const upper=new T.Vector3(),temp=new T.Vector3(),pole=new T.Vector3(),elbow=new T.Vector3(),inverse=new T.Quaternion();
// Two-link pose in torso space. Both wrists follow the weapon during aim and recoil.
export function reachWeapon(model){
  const gun=model.gun;
  for(const {sh,el,side,hand,target} of model.arms){
    temp.copy(target).applyQuaternion(gun.quaternion).add(gun.position).sub(sh.position);
    const dist=T.MathUtils.clamp(temp.length(),.09,.587);
    temp.normalize();
    pole.set(side*.8,-1,-.28);
    pole.addScaledVector(temp,-pole.dot(temp)).normalize();
    const along=(.3*.3-.29*.29+dist*dist)/(2*dist);
    elbow.copy(temp).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,.09-along*along)));
    sh.quaternion.setFromUnitVectors(DOWN,upper.copy(elbow).normalize());
    temp.multiplyScalar(dist).sub(elbow).normalize().applyQuaternion(inverse.copy(sh.quaternion).invert());
    el.quaternion.setFromUnitVectors(DOWN,temp);
    hand.rotation.set(.4,0,-side*.52);
  }
}

function soldier(type,bank,flashTexture,hitGeo,hitMaterial){
  const root=bank.operator.clone(), get=name=>root.getObjectByName(name);
  const body=get("Body"),torso=get("Torso"),headG=get("Head"),legs=[],arms=[],hit=[],mats=[];
  const heavy=type==="heavy",rusher=type==="rusher";
  const tint=heavy?0x8d9dac:rusher?0xffad77:0xffffff;
  const uniform=body.getObjectByProperty("isMesh",true).material.clone();
  uniform.color.setHex(tint);mats.push(uniform);
  body.traverse(m=>{
    if(!m.isMesh)return;
    m.material=uniform;
    m.castShadow=true;
    m.receiveShadow=true;
  });
  // Simple invisible hit volumes move with each joint. Mesh detail never affects raycast cost.
  function volume(joint,x,y,z,w,h,d,part="body"){
    const proxy=new T.Mesh(hitGeo,hitMaterial);
    proxy.position.set(x,y,z);proxy.scale.set(w,h,d);proxy.userData.part=part;
    proxy.visible=false;joint.add(proxy);hit.push(proxy);
  }
  volume(body,0,1,0,.39,.25,.26);
  volume(torso,0,.23,.013,.44,.45,.35);
  volume(headG,0,.154,.005,.238,.305,.25,"head");
  for(const [suffix,side] of [["L",-1],["R",1]]){
    const hip=get("Hip"+suffix),shin=get("Shin"+suffix);
    const sh=get("Shoulder"+suffix),el=get("Elbow"+suffix),hand=get("Hand"+suffix);
    hip.rotation.z=side*.075;
    volume(hip,0,-.2,0,.19,.45,.22);volume(shin,0,-.244,.01,.17,.54,.21);
    volume(sh,0,-.12,0,.155,.36,.16);volume(el,0,-.135,0,.12,.31,.12);
    legs.push({hip,shin});
    arms.push({sh,el,hand,side,target:new T.Vector3(side*.02,side>0?-.065:-.055,side>0?-.09:.14)});
  }
  const gun=new T.Group(),id=heavy?"drum":rusher?"m4":"ak",prop=bank[id].clone();
  const metal=prop.getObjectByProperty("isMesh",true).material.clone();
  prop.traverse(m=>{if(m.isMesh){m.material=metal;m.castShadow=true;}});
  mats.push(metal);
  prop.rotation.y=-Math.PI/2;prop.scale.setScalar(.86);
  gun.add(prop);gun.position.set(.088,.31,.355);torso.add(gun);
  const muzzle=new T.Object3D();muzzle.position.set(0,heavy?.008:0,heavy?.39:.418);gun.add(muzzle);
  const flash=new T.Sprite(new T.SpriteMaterial({map:flashTexture,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  flash.position.copy(muzzle.position);flash.visible=false;gun.add(flash);
  const model={root,body,torso,headG,legs,arms,gun,muzzle,flash,hit,mats,articulated:true};
  reachWeapon(model);
  return model;
}

export async function installEquipment(A,C){
  const surfaces=loadSurfaces();
  const results=await Promise.allSettled(ids.map(loadModel)),bank={};
  results.forEach((result,i)=>{
    if(result.status==="fulfilled")bank[ids[i]]=result.value;
    else console.warn("BLACKLINE model unavailable",ids[i],result.reason);
  });
  const material=(color,roughness)=>new T.MeshStandardMaterial({color,roughness,map:A.TEX.fabric.map});
  const cloth={unit:new T.SphereGeometry(1,14,10),fabric:material(0x756848,.92),
    leather:material(0x484633,.78),dark:material(0x24241f,.72)};
  applySurfaces(A,cloth,await surfaces);
  // Keep the original three weapons playable even if a network transfer fails.

  C.weapons.forEach(spec=>{
    if(!spec.model)return;
    if(!bank[spec.model]){
      if(spec.id==="ar"){
        Object.assign(spec,{short:"MK-7",model:null,muzzleZ:-.74,sightY:.128});
        for(const l of Object.values(C.strings))l.weapons[0]=l.weapons[0].replace("M4","MK-7");
      }
      else {spec.unavailable=true;A.models[spec.id]=()=>new T.Group();}
      return;
    }
    A.models[spec.id]=()=>viewModel(spec,bank[spec.model],cloth);
  });

  A.throwModel=id=>bank[id].clone();
  if(bank.operator&&bank.ak&&bank.m4&&bank.drum){
    const geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
    const dispose=A.release,resources=new WeakMap();
    A.buildSoldier=type=>{
      const m=soldier(type,bank,A.TEX.flash,geo,mat);
      resources.set(m.root,[...m.mats,m.flash.material]);
      return m;
    };
    A.release=group=>{
      const local=resources.get(group);
      if(!local){dispose(group);return;}
      group.removeFromParent();
      for(const m of local)m.dispose();
      resources.delete(group);
    };
  }
}
