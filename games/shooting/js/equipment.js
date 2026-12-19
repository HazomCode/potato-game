// GLB equipment for BLACKLINE V1.
//
// Essential models load during deploy. The rest of the arsenal is lazy: a
// placeholder viewmodel is registered immediately, the optimized model is
// fetched on first equip (and warmed sequentially while idle), then attached
// without rebuilding the HUD or weapon state.
import {THREE as T} from "./assets.js";
import {loadSurfaces,applySurfaces} from "./surfaces.js?v=v1-20261219";
import {parseOptimizedModel,V1_VERSION} from "./v1-loader.js?v=v1-20261219";
import {prepareGlbMap,installGlbMap} from "./map-v1.js?v=v1-20261219";

export {V1_VERSION};
const legacyShared=new Set(["m4","ak","drum","tt","operator"]);
const files=new Map(), bank={};
let sharedFinish, clothRef;
const pendingWeapons=new Map();

export function loadModel(id,onProgress){
  if(!files.has(id)){
    const request=parseOptimizedModel(id,onProgress).then(scene=>{
      scene.traverse(m=>{
        if(!m.isMesh) return;
        m.frustumCulled=true;
        const materials=Array.isArray(m.material)?m.material:[m.material];
        for(const material of materials){
          if(!material) continue;
          material.envMapIntensity=Math.max(material.envMapIntensity||0,legacyShared.has(id)?1.25:1.05);
          for(const value of Object.values(material)){
            if(value?.isTexture) value.anisotropy=4;
          }
        }
        if(legacyShared.has(id)){
          // Existing models share one embedded atlas; keep one GPU copy.
          if(sharedFinish){ m.material=sharedFinish; return; }
          sharedFinish=m.material;
          sharedFinish.metalness=.71;
          sharedFinish.envMapIntensity=1.25;
        }
      });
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
  // Quantized geometry bounds are in normalized space; never frustum-cull a
  // camera-attached viewmodel against those bounds.
  prop.traverse(m=>{if(m.isMesh)m.frustumCulled=false;});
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
  grip(g,.006,gripY*scale,gripZ*scale,false,cloth);
  if(supportZ!=null) grip(g,-.014,supportY*scale,supportZ*scale,true,cloth);
  const rest=magazine?.position.y, slideRest=slide?.position.x;
  g.userData.pose=(reload,shot)=>{
    if(magazine) magazine.position.y=rest-(.27/Math.max(scale,.01))*reload;
    if(slide) slide.position.x=slideRest-shot*(.028/Math.max(scale,.01));
  };
  return g;
}

function lazyViewModel(spec){
  const group=new T.Group();
  group.userData.loading=true;
  const ensure=()=>{
    if(group.userData.ready) return Promise.resolve(group);
    if(!pendingWeapons.has(spec.id)){
      const request=loadModel(spec.model).then(source=>{
        const built=viewModel(spec,source,clothRef);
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

function soldier(type,flashTexture,hitGeo,hitMaterial){
  const root=bank.operator.clone(), get=name=>root.getObjectByName(name);
  const body=get("Body"),torso=get("Torso"),headG=get("Head"),legs=[],arms=[],hit=[],mats=[];
  const heavy=type==="heavy",rusher=type==="rusher",warden=type==="warden";
  const tint=warden?0x59636e:heavy?0x8d9dac:rusher?0xffad77:0xffffff;
  const uniform=body.getObjectByProperty("isMesh",true).material.clone();
  uniform.color.setHex(tint);mats.push(uniform);
  body.traverse(m=>{
    if(!m.isMesh)return;
    m.material=uniform;
    m.castShadow=true;
    m.receiveShadow=true;
  });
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
  const gun=new T.Group(),id=heavy?"drum":rusher?"m4":warden&&bank.bullpup?"bullpup":"ak",prop=bank[id].clone();
  const metal=prop.getObjectByProperty("isMesh",true)?.material?.clone();
  if(metal){
    prop.traverse(m=>{if(m.isMesh){m.material=metal;m.castShadow=true;}});
    mats.push(metal);
  }
  prop.traverse(m=>{if(m.isMesh)m.frustumCulled=false;});
  prop.rotation.y=id==="bullpup"?Math.PI:-Math.PI/2;
  prop.scale.setScalar(id==="bullpup"?.82:.86);
  gun.add(prop);gun.position.set(.088,.31,.355);torso.add(gun);
  const muzzle=new T.Object3D();muzzle.position.set(0,heavy?.008:0,heavy?.39:.418);gun.add(muzzle);
  const flash=new T.Sprite(new T.SpriteMaterial({map:flashTexture,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  flash.position.copy(muzzle.position);flash.visible=false;gun.add(flash);
  const model={root,body,torso,headG,legs,arms,gun,muzzle,flash,hit,mats,articulated:true};
  reachWeapon(model);
  return model;
}

// Black Squad is a static GLB (no skin/animation). Keep the engine contract
// with dummy joints and animate the whole body in the renderer: gait bob,
// lean, aim sway, recoil and death fall still read clearly in combat.
function blackSquad(flashTexture,hitGeo,hitMaterial){
  const root=new T.Group(),body=new T.Group();root.add(body);
  const mesh=bank.blacksquad.clone();
  mesh.traverse(m=>{if(m.isMesh)m.frustumCulled=false;});
  mesh.scale.setScalar(.92);
  mesh.rotation.y=0;
  body.add(mesh);
  const mats=[],hit=[],geometries=[];
  // Source is a static T-pose with merged materials. Bend both arm regions
  // toward a two-handed firing pose by rotating vertices around the shoulders.
  const shoulderY=1.48;
  const armTargets={ "1":new T.Vector3(.18,1.18,.48),"-1":new T.Vector3(-.10,1.24,.60)};
  mesh.traverse(m=>{
    if(!m.isMesh) return;
    m.geometry=m.geometry.clone();geometries.push(m.geometry);
    // Dequantize normalized integer attributes before vertex deformation.
    for(const [name,attribute] of Object.entries(m.geometry.attributes)){
      if(attribute.array instanceof Float32Array&&!attribute.normalized) continue;
      const values=new Float32Array(attribute.count*attribute.itemSize);
      for(let i=0;i<attribute.count;i++)
        for(let j=0;j<attribute.itemSize;j++)
          values[i*attribute.itemSize+j]=attribute.getComponent(i,j);
      m.geometry.setAttribute(name,new T.BufferAttribute(values,attribute.itemSize,false));
    }
    const pos=m.geometry.attributes.position;
    const point=new T.Vector3(),rel=new T.Vector3(),rotated=new T.Vector3();
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i);
      const side=Math.sign(point.x);
      if(!side||Math.abs(point.x)<.28||point.y<1.14) continue;
      const shoulder=new T.Vector3(side*.30,shoulderY,0);
      const targetDir=armTargets[String(side)].clone().sub(shoulder).normalize();
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(side,0,0),targetDir);
      rel.copy(point).sub(shoulder);
      rotated.copy(rel).applyQuaternion(q);
      const blend=T.MathUtils.smoothstep(Math.abs(point.x),.28,.55);
      point.copy(shoulder).add(rel.lerp(rotated,blend));
      pos.setXYZ(i,point.x,point.y,point.z);
    }
    pos.needsUpdate=true;
    m.geometry.computeVertexNormals();
    m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();
  });
  mesh.traverse(m=>{
    if(!m.isMesh) return;
    m.castShadow=true;m.receiveShadow=true;
    const materials=Array.isArray(m.material)?m.material:[m.material];
    const clones=materials.map(material=>{
      const clone=material.clone();mats.push(clone);return clone;
    });
    m.material=Array.isArray(m.material)?clones:clones[0];
  });
  const torso=new T.Group();torso.position.set(0,1.12,0);body.add(torso);
  const headG=new T.Group();headG.position.set(0,1.62,0);body.add(headG);
  const legs=[],arms=[];
  for(const side of [-1,1]){
    const hip=new T.Group();hip.position.set(side*.12,.98,0);body.add(hip);
    const shin=new T.Group();shin.position.set(0,-.46,0);hip.add(shin);
    legs.push({hip,shin});
    const sh=new T.Group();sh.position.set(side*.27,1.52,0);body.add(sh);
    const el=new T.Group();el.position.set(0,-.3,0);sh.add(el);
    const hand=new T.Group();hand.position.set(0,-.3,0);el.add(hand);
    arms.push({sh,el,hand,side,target:new T.Vector3()});
  }
  function volume(x,y,z,w,h,d,part="body"){
    const proxy=new T.Mesh(hitGeo,hitMaterial);
    proxy.position.set(x,y,z);proxy.scale.set(w,h,d);proxy.userData.part=part;
    proxy.visible=false;body.add(proxy);hit.push(proxy);
  }
  volume(0,.62,0,.46,1.05,.34);
  volume(0,1.28,0,.52,.62,.38);
  volume(0,1.72,0,.3,.36,.3,"head");
  volume(-.14,.42,0,.22,.82,.26);
  volume(.14,.42,0,.22,.82,.26);

  const gun=new T.Group();gun.position.set(0,1.3,.38);body.add(gun);
  if(bank.bullpup){
    const prop=bank.bullpup.clone();
    prop.scale.setScalar(.84);
    prop.rotation.y=Math.PI;
    prop.traverse(m=>{if(m.isMesh)m.castShadow=true;});
    gun.add(prop);
  }
  const muzzle=new T.Object3D();muzzle.position.set(0,.03,.34);gun.add(muzzle);
  const flash=new T.Sprite(new T.SpriteMaterial({map:flashTexture,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  flash.position.copy(muzzle.position);flash.visible=false;gun.add(flash);
  return {root,body,torso,headG,legs,arms,gun,muzzle,flash,hit,mats,geometries,
          articulated:false,staticElite:true};
}

export async function installEquipment(A,C,onProgress){
  const surfaces=loadSurfaces();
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

  const lazyGroups=new Map();
  C.weapons.forEach(spec=>{
    if(!spec.model) return;
    if(spec.id==="ar"&&!bank.m4){
      Object.assign(spec,{short:"MK-7",model:null,muzzleZ:-.74,sightY:.128});
      for(const l of Object.values(C.strings)) l.weapons[0]=l.weapons[0].replace("M4","MK-7");
      return;
    }
    A.models[spec.id]=()=>{
      if(bank[spec.model]) return viewModel(spec,bank[spec.model],clothRef);
      const group=lazyViewModel(spec);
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
    const group=new T.Group();
    loadModel(id).then(source=>group.add(source.clone())).catch(()=>{});
    return group;
  };

  // Selected GLB maps only: prepare downloads/parses one map; layout installs it.
  A.prepareMap=(def,progress)=>prepareGlbMap(def,progress);
  for(const def of C.maps){
    if(def.glb) A.layouts[def.id]=()=>installGlbMap(A,def);
  }

  if(bank.operator&&bank.ak&&bank.m4&&bank.drum){
    const geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
    const dispose=A.release,resources=new WeakMap();
    A.buildSoldier=type=>{
      const m=type==="warden"&&bank.blacksquad
        ? blackSquad(A.TEX.flash,geo,mat)
        : soldier(type,A.TEX.flash,geo,mat);
      resources.set(m.root,[...m.mats,...(m.geometries||[]),m.flash.material]);
      return m;
    };
    A.release=group=>{
      const local=resources.get(group);
      if(!local){dispose(group);return;}
      group.removeFromParent();
      for(const m of local) m.dispose();
      resources.delete(group);
    };
  }
}
