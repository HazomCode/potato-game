import {interiorKit,fitInterior} from "./sector-art.js?v=patrol-20261219";
// All imported maps use one world transform, one owner and one set of
// surfaces for rendering, movement, navigation and line of sight.
import {THREE as T} from "./assets.js?v=patrol-20261219";
import {parseOptimizedModel} from "./v1-loader.js?v=patrol-20261219";
import {bakeGeometry,disposeSource} from "./model-assets.js?v=patrol-20261219";
import {terrainIndex} from "./terrain.js?v=patrol-20261219";

let prepared=null;
export async function prepareGlbMap(def,onProgress){
  if(prepared?.scene)disposeSource(prepared.scene);
  const ticket=prepared={id:def.id};
  try{
    const scene=await parseOptimizedModel(def.glb,onProgress);
    if(ticket!==prepared){disposeSource(scene);return;}
    ticket.scene=scene;
  }catch(error){
    console.warn("BLACKLINE using procedural cover for "+def.id,error);
  }
}

// Share vertices inside each spatial batch, without copying an entire map
// attribute array for every region.
function chunk(source,indices){
  const geometry=new T.BufferGeometry(),remap=new Map();
  geometry.setIndex(indices.map(i=>{
    if(!remap.has(i))remap.set(i,remap.size);
    return remap.get(i);
  }));
  for(const [name,attr] of Object.entries(source.attributes)){
    const n=attr.itemSize,values=new Float32Array(remap.size*n);
    for(const [i,j] of remap)for(let k=0;k<n;k++)values[j*n+k]=attr.getComponent(i,k);
    geometry.setAttribute(name,new T.BufferAttribute(values,n));
  }
  geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return geometry;
}

// Slice walls at waist height for the radar. Avoid drawing the full
// bounding rectangles of rotated faces or the ceilings above each room.
function recordRadarEdge(W,p,q,r){
  const line=[];
  for(const [a,b] of [[p,q],[q,r],[r,p]]){
    if((a.y<1)===(b.y<1))continue;
    const t=(1-a.y)/(b.y-a.y);
    line.push(a.x+t*(b.x-a.x),a.z+t*(b.z-a.z));
  }
  if(line.length===4&&Math.hypot(line[0]-line[2],line[1]-line[3])>.14)W.radarEdges.push(line);
}

function installGeometry(A,def,scene){
  const {W}=A,retained=new Set(),kit=interiorKit(T,A,def);
  scene.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(scene,true),center=bounds.getCenter(new T.Vector3());
  const scale=def.mapScale;
  const transform=new T.Matrix4().makeScale(scale,scale,scale)
    .multiply(new T.Matrix4().makeTranslation(-center.x,-def.floorBaseY,-center.z));
  const p=new T.Vector3(),q=p.clone(),r=p.clone(),normal=p.clone(),edge=p.clone();

  scene.traverse(o=>{
    if(!o.isMesh)return;
    // These unwrapped helper planes duplicate the textured walkable surface
    // and bridge empty space outside the building.
    if(o.material.name==="Default-Material"&&!o.geometry.attributes.uv)return;
    const g=bakeGeometry(o,transform),pos=g.attributes.position,ix=g.index?.array;
    const m=o.material, decal=/blood|xueji/i.test(m.name);
    // Millimetre-scale quantization differs between material partitions.
    if(!decal)for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i))<.018)pos.setY(i,0);
    if(decal&&!m.map)return g.dispose();
    if(decal)Object.assign(m,{transparent:true,blending:T.MultiplyBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,depthWrite:false});
    const groups=new Map(),keys=new Set();
    for(let i=0;i<(ix?.length??pos.count);i+=3){
      const u=ix?ix[i]:i,v=ix?ix[i+1]:i+1,w=ix?ix[i+2]:i+2;
      p.fromBufferAttribute(pos,u);q.fromBufferAttribute(pos,v);r.fromBufferAttribute(pos,w);
      normal.crossVectors(edge.subVectors(q,p),normal.subVectors(r,p));
      if(normal.lengthSq()<1e-12)continue;
      normal.normalize();
      const key=[u,v,w].sort((a,b)=>a-b).join(",");
      if(keys.has(key))continue;
      keys.add(key);
      const wall=!decal&&Math.abs(normal.y)<.75;
      if(!decal)W.terrain.add(p,q,r);
      if(wall)recordRadarEdge(W,p,q,r);
      const finish=decal?"":kit.classify(m.name,p,q,r,normal);
      const region=[finish,Math.floor((p.x+q.x+r.x)/72),Math.floor((p.z+q.z+r.z)/72),wall].join(",");
      if(!groups.has(region))groups.set(region,{wall,finish,indices:[]});
      groups.get(region).indices.push(u,v,w);
      W.glbStats.triangles++;
    }
    // The environment contains open wall sheets. Only their bucket needs
    // two-sided shading. Solid box props keep ordinary front-face winding.
    let wallMat;
    for(const {wall,finish,indices} of groups.values()){
      const material=finish?kit.mats[finish]:wall?(wallMat??=m.clone()):m;
      if(wall)material.side=T.DoubleSide;
      material.userData.kind="concrete";
      retained.add(material);
      const geometry=chunk(g,indices),mesh=new T.Mesh(geometry,material);
      if(finish)kit.project(geometry,finish);
      mesh.userData.decal=decal;
      mesh.name=def.id+"-"+(wall?"wall":decal?"decal":"surface");
      mesh.castShadow=!decal&&(wall||geometry.boundingBox.max.y>.15);mesh.receiveShadow=true;
      mesh.userData.noBatch=true;mesh.userData.bounds=geometry.boundingBox.clone();
      mesh.matrixAutoUpdate=false;
      W.group.add(mesh);
      if(!decal)W.occluders.push(mesh);
      W.glbStats.chunks++;
    }
    if(wallMat)retained.add(m);
    g.dispose();
  });
  disposeSource(scene,retained);
}

function box(A,x,z,w,h,d,mat,tag,y=0){
  const {W}=A;
  const geometry=A.cached(["solid",w,h,d,mat.userData.texScale].join("/"),()=>{
    const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv;
    const size=mat.userData.texScale||2;
    const faces=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
    for(let i=0;i<24;i++){
      const [u,v]=faces[i>>2];
      uv.setXY(i,uv.getX(i)*u/size,uv.getY(i)*v/size);
    }
    return g;
  });
  const mesh=new T.Mesh(geometry,mat);
  mesh.position.set(x,y+h/2,z);mesh.castShadow=mesh.receiveShadow=true;
  mesh.name=tag;W.group.add(mesh);W.occluders.push(mesh);
  W.colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,bottom:y,top:y+h,tag});
  return mesh;
}

function perimeter(A,def){
  const [x,z]=def.extent,t=.6,h=8;
  const m=def.id==="cabin"?A.M.wood:A.M.concreteDark;
  for(const sign of [-1,1]){
    box(A,0,sign*(z+t/2),2*(x+t),h,t,m,"perimeter");
    box(A,sign*(x+t/2),0,t,h,2*z,m,"perimeter");
  }
}

function fallback(A,def){
  const [x,z]=def.extent;
  for(const sign of [-1,1]){
    for(const k of [-1,0,1]){
      box(A,sign*x*.48,k*z*.54,1,3.6,z*.28,A.M.concreteDark,"fallback-wall");
      box(A,sign*x*.23,k*z*.54+sign*5,x*.31,2.6,.6,A.M.concrete,"fallback-wall");
    }
  }
}
function addBarrel(A,x,z,explosive=true){
  const W=A.W, group=new T.Group(); group.position.set(x,0,z); W.group.add(group);
  const mesh=new T.Mesh(
    A.cached("v2-barrel",()=>{
      const g=new T.CylinderGeometry(.35,.35,.96,18),uv=g.attributes.uv;
      for(let i=0;i<2*(g.parameters.radialSegments+1);i++)uv.setX(i,uv.getX(i)*2);
      return g;
    }),
    explosive?A.M.redBarrel:A.M.oliveBarrel
  );
  mesh.position.y=.48; mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh);
  for(const y of [.18,.48,.78]){
    const rib=new T.Mesh(A.cached("v1-barrel-rib",()=>new T.TorusGeometry(.342,.008,6,20)),A.M.darkSteel);
    rib.rotation.x=Math.PI/2; rib.position.y=y; group.add(rib);
  }
  const collider={minX:x-.35,maxX:x+.35,minZ:z-.35,maxZ:z+.35,top:.96,bottom:0,tag:"barrel"};
  W.colliders.push(collider); W.occluders.push(mesh);
  const barrel={group,mesh,pos:new T.Vector3(x,0,z),collider,alive:true,explosive,hp:22};
  mesh.userData.barrel=barrel; W.barrels.push(barrel);
  return barrel;
}

function placeObjects(A,def){
  const {W}=A,[ex,ez]=def.extent;
  const points=[],terrain=W.terrain;
  const clear=(x,z,r)=>A.isClear(x,z,r)&&!terrain.blocked(x,z,r,0,2.15);
  // Use actual ground triangles for placement. The safety floor under gaps
  // must never generate spawns in the void outside the authored map.
  for(let x=-ex+3;x<=ex-3;x+=2)for(let z=-ez+3;z<=ez-3;z+=2){
    if(!W.glbStats.fallback&&!terrain.query(1,x-.01,x+.01,-.04,.04,z-.01,z+.01,()=>true))continue;
    if(clear(x,z,1.05))points.push(new T.Vector3(x,0,z));
  }
  const [hx,hz]=def.spawnHint;
  const dist=p=>Math.hypot(p.x-hx,p.z-hz);
  W.selectSpawn=candidates=>{
    const ray=new T.Raycaster(),dir=new T.Vector3(),eye=dir.clone();
    let spawn,best=-Infinity,yaw=0;
    W.group.updateMatrixWorld(true);
    const sorted=[...candidates].sort((a,b)=>dist(a)-dist(b));
    for(const p of sorted.slice(0,16)){
      if(!clear(p.x,p.z,.8))continue;
      for(const turn of [0,Math.PI/2,-Math.PI/2,Math.PI]){
        const angle=Math.atan2(p.x,p.z)+turn;
        dir.set(-Math.sin(angle),0,-Math.cos(angle));
        ray.set(eye.copy(p).setY(1.68),dir);ray.far=28;
        const view=ray.intersectObjects(W.occluders,false)[0]?.distance??28;
        const score=view-dist(p)*.33-Math.abs(turn)*2+(clear(p.x,p.z,1.8)?5:0);
        if(score>best){spawn=p;best=score;yaw=angle;}
      }
    }
    spawn??=sorted[0];
    if(!spawn)throw new Error("No clear floor in "+def.id);
    return [spawn.x,spawn.z,yaw];
  };
  W.def.spawn=W.selectSpawn(points);
  const spawn=new T.Vector3(W.def.spawn[0],0,W.def.spawn[1]);
  // Alternate low and full-height cover across the interior lanes.
  const used=[spawn];
  function reserve(x,z,pad){
    const target=new T.Vector3(x,0,z);
    let best=Infinity,choice;
    for(const p of points){
      const d=p.distanceToSquared(target);
      if(d>=best||used.some(q=>q.distanceToSquared(p)<64)||!clear(p.x,p.z,pad))continue;
      choice=p;best=d;
    }
    if(choice)used.push(choice);
    return choice;
  }
  for(const [i,[x,z]] of def.cover.entries()){
    const p=reserve(x,z,1.65);
    if(!p)continue;
    const [w,d]=i%2?[1.12,1.8]:[1.8,1.12],h=i%3===1?1.86:1.08;
    box(A,p.x,p.z,w,h,d,A.M.crate,"crate");
    box(A,p.x,p.z,w,.09,d,A.M.metalDark,"cap",h);
    // Recessed straps remain inside the collision footprint.
    for(const side of [-1,1]){
      const strap=new T.Mesh(A.cached("strap-"+h,()=>new T.BoxGeometry(.072,h,.012)),A.M.darkSteel);
      strap.position.set(p.x+side*w*.31,h/2,p.z+d/2-.004);
      W.group.add(strap);
      const back=strap.clone();back.position.z=p.z-d/2+.004;W.group.add(back);
    }
  }
  for(const [i,type] of ["health","ammo","armor","ammo","health"].entries()){
    const angle=2*Math.PI*i/5;
    const p=reserve(Math.sin(angle)*ex*.68,Math.cos(angle)*ez*.68,1);
    if(p)A.pickup(type,p.x,p.z);
    const b=reserve(Math.sin(angle+.55)*ex*.55,Math.cos(angle+.55)*ez*.55,1);
    if(b)addBarrel(A,b.x,b.z,i!==3);
  }
  A.buildColliderIndex();
  W.waypoints=points.filter(p=>p.distanceToSquared(spawn)>4&&clear(p.x,p.z,.62));
  W.covers=[];
  for(const p of W.waypoints){
    if(W.covers.length>=140)break;
    for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=p.x-nx*1.25,z=p.z-nz*1.25;
      if((terrain.blocked(x,z,.35,.55,.8)||!A.isClear(x,z,.35))&&
         W.covers.every(c=>c.pos.distanceToSquared(p)>12)){
        W.covers.push({pos:p,nx,nz});break;
      }
    }
  }
  const lamps=[];
  for(const p of [spawn,...W.waypoints]){
    if(lamps.length===5)break;
    if(lamps.some(q=>p.distanceToSquared(q)<225))continue;
    const roof=terrain.ceiling(p.x,p.z,.1,2.4);
    if(roof>9)continue;
    const lamp=new T.PointLight(def.id==="hospital"?0xe1f2ff:0xffe1ba,34,16,1.8);
    lamp.position.copy(p).setY(Math.min(4.2,roof-.3));W.group.add(lamp);lamps.push(p);
  }
}

export function installGlbMap(A,def){
  const {W}=A;
  const scene=prepared?.id===def.id?prepared.scene:null;
  prepared=null;
  W.terrain=terrainIndex();W.radarEdges=[];
  W.glbStats={chunks:0,triangles:0,fallback:!scene};
  if(scene)installGeometry(A,def,scene);
  else {W.groundMesh.position.y=0;fallback(A,def);}
  perimeter(A,def);
  A.buildColliderIndex();
  placeObjects(A,def);
  if(scene)fitInterior(T,W);
  return W.glbStats;
}
