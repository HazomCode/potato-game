// Shared skeleton for the segmented operator, skinned Warden and offline meshes.
import {THREE as T} from "./assets.js?v=patrol-20261219";
import {bakeGeometry} from "./model-assets.js?v=patrol-20261219";

function boneAt(node,name){
  const bone=new T.Bone();
  bone.name=name;
  bone.position.copy(node.position);
  bone.quaternion.copy(node.quaternion);
  node.parent.add(bone);
  node.removeFromParent();
  while(node.children.length)bone.add(node.children[0]);
  return bone;
}

// The elite GLB arrives in a T-pose without skin data. Weight its four
// material groups once in metres, blending across each joint. Both renderers
// use the same bind matrices, with a separate skeleton per actor.
const templates=new WeakMap();
function eliteParts(source){
  if(templates.has(source))return templates.get(source);
  source.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(source,true);
  const scale=1.92/(box.max.y-box.min.y);
  const matrix=new T.Matrix4().makeScale(scale,scale,scale);
  matrix.setPosition(0,-box.min.y*scale,0);
  const parts=[];
  source.traverse(o=>{
    if(!o.isMesh)return;
    const g=bakeGeometry(o,matrix),p=g.attributes.position;
    const indices=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),a=Math.abs(x),y=p.getY(i);
      const arm=x>0?6:3,leg=x>0?11:9;
      let from=0,to=0,w=0;
      if(g.boundingBox.min.y>1.46){
        from=to=2;
      }else if(y>1.26&&a>.21){
        if(a<.4){from=1;to=arm;w=T.MathUtils.smoothstep(a,.21,.32);}
        else if(a<.67){from=arm;to=arm+1;w=T.MathUtils.smoothstep(a,.46,.59);}
        else {from=arm+1;to=arm+2;w=T.MathUtils.smoothstep(a,.71,.78);}
      }else if(y>.99){
        from=0;to=1;w=T.MathUtils.smoothstep(y,.99,1.19);
      }else if(y>.74){
        from=0;to=leg;w=1-T.MathUtils.smoothstep(y,.82,1);
      }else{
        from=leg;to=leg+1;w=1-T.MathUtils.smoothstep(y,.45,.62);
      }
      indices[4*i]=from;indices[4*i+1]=to;
      weights[4*i]=1-w;weights[4*i+1]=w;
    }
    g.setAttribute("skinIndex",new T.Uint16BufferAttribute(indices,4));
    g.setAttribute("skinWeight",new T.Float32BufferAttribute(weights,4));
    parts.push({geometry:g,material:o.material});
  });
  templates.set(source,parts);
  return parts;
}

export function skinElite(m,source){
  const {root,body,torso,headG,arms,legs}=m;
  // Bind before the weapon socket or the first animated pose is applied.
  root.updateMatrixWorld(true);
  const skeleton=new T.Skeleton([body,torso,headG,
    ...arms.flatMap(a=>[a.sh,a.el,a.hand]),...legs.flatMap(l=>[l.hip,l.shin])]);
  for(const part of eliteParts(source)){
    const finish=part.material.clone();
    const mesh=new T.SkinnedMesh(part.geometry,finish);
    mesh.bind(skeleton,new T.Matrix4());
    mesh.castShadow=mesh.receiveShadow=true;
    // Include the outstretched arms and both death poses in the culling bound.
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.75,0),2.24);
    m.mats.push(finish);root.add(mesh);
  }
  m.skeleton=skeleton;
}

export function rigSoldier(m,weapon,elite){
  m.body=boneAt(m.body,"Hips");
  // Authored body origin is at the soles. Shift the pivot, keeping bind pose.
  m.body.position.y+=.99;
  for(const node of m.body.children)node.position.y-=.99;
  m.torso=boneAt(m.torso,"Spine");
  m.headG=boneAt(m.headG,"Head");
  for(let i=0;i<2;i++){
    const a=m.arms[i],l=m.legs[i],side=i?"Right":"Left";
    l.hip=boneAt(l.hip,side+"UpLeg");
    l.shin=boneAt(l.shin,side+"Leg");
    a.sh=boneAt(a.sh,side+"Arm");
    a.el=boneAt(a.el,side+"ForeArm");
    if(!a.hand){
      const glove=a.el.children.find(o=>o.isMesh&&o.position.y<-.29);
      a.hand=new T.Bone();a.hand.position.set(0,-.30,0);a.el.add(a.hand);
      if(glove){a.hand.add(glove);glove.position.set(0,-.02,0);}
    }else a.hand=boneAt(a.hand,side+"Hand");
    a.hand.name=side+"Hand";
    a.upper=a.el.position.length();a.lower=a.hand.position.length();
  }
  if(elite)skinElite(m,elite);
  const socket=new T.Bone();socket.name="Weapon_R";
  m.arms[1].hand.add(socket);socket.add(m.gun);
  m.socket=socket;
  m.weaponId=weapon.model||weapon.id;
  m.capacity=weapon.magSize;m.reloadSeconds=weapon.reload;
  const grip={ak:.20,m4:.135,drum:.185,bullpup:.09}[m.weaponId]??.13;
  m.gun.rotation.set(0,0,0);
  m.gun.position.set(-.018,0,grip);
  m.wristOffset=m.gun.position.clone().negate();
  m.support=new T.Vector3(-.025,.025,m.weaponId==="bullpup"?.12:.095);
  // A common carrier isolates reload travel from nested GLB axes and scales.
  const magazine=m.gun.getObjectByName("Magazine")||
    m.gun.children.find(o=>o.isMesh&&o.position.y<-.12);
  if(magazine){
    const carrier=new T.Group();carrier.name="MagazineCarrier";m.gun.add(carrier);
    carrier.attach(magazine);
    const center=new T.Box3().setFromObject(magazine,true).getCenter(new T.Vector3());
    m.magCenter=m.gun.worldToLocal(center);
    m.magazine=carrier;
  }
  return m;
}
