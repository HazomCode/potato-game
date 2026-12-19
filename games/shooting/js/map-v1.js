// Selected-map GLB integration for BLACKLINE V1.
//
// Source maps arrive as a few merged meshes, not semantic room/prop objects.
// This module therefore chunks triangles spatially for frustum culling and
// derives conservative ground-level AABB collision, cover and patrol points
// from the transformed geometry. Bullet/line-of-sight occlusion uses the
// chunk meshes themselves, so walls stop rounds at their real surfaces.
import {THREE as T} from "./assets.js";
import {parseOptimizedModel} from "./v1-loader.js";

const prepared=new Map();

export async function prepareGlbMap(def,onProgress){
  if(!def.glb) return null;
  const scene=await parseOptimizedModel(def.glb,onProgress);
  prepared.set(def.id,scene);
  return scene;
}


// Optimized GLBs use normalized integer attributes (KHR_mesh_quantization).
// Convert to float before baking transforms; writing metre coordinates back
// into an Int16Array would truncate/clamp them and collapse the map.
function dequantizeGeometry(geometry){
  for(const [name,attribute] of Object.entries(geometry.attributes)){
    if(attribute.array instanceof Float32Array&&!attribute.normalized) continue;
    const values=new Float32Array(attribute.count*attribute.itemSize);
    for(let i=0;i<attribute.count;i++)
      for(let j=0;j<attribute.itemSize;j++)
        values[i*attribute.itemSize+j]=attribute.getComponent(i,j);
    geometry.setAttribute(name,new T.BufferAttribute(values,attribute.itemSize,false));
  }
  return geometry;
}

function transformedMeshes(A,scene,def){
  scene.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(scene);
  const size=bounds.getSize(new T.Vector3());
  const center=bounds.getCenter(new T.Vector3());
  const scale=def.mapScale||Math.min(1.25,(def.bounds*1.86)/Math.max(size.x,size.z,1));
  const yaw=def.mapYaw||0;
  const normalize=new T.Matrix4()
    .makeTranslation(0,-(def.floorBaseY??bounds.min.y)*scale+(def.floorY||0),0)
    .multiply(new T.Matrix4().makeRotationY(yaw))
    .multiply(new T.Matrix4().makeScale(scale,scale,scale))
    .multiply(new T.Matrix4().makeTranslation(-center.x,0,-center.z));
  const meshes=[];
  scene.traverse(object=>{
    if(!object.isMesh||!object.geometry?.attributes?.position) return;
    const geometry=dequantizeGeometry(object.geometry.clone())
      .applyMatrix4(object.matrixWorld)
      .applyMatrix4(normalize);
    const material=(!object.material?.map||object.material.name==="Default-Material")
      ? A.M.concreteDark : object.material;
    meshes.push({geometry,material,name:object.name||def.id});
  });
  return {meshes,scale,size,bounds};
}

function triangleIndices(geometry){
  if(geometry.index) return geometry.index.array;
  const count=geometry.attributes.position.count;
  const indices=new Uint32Array(count);
  for(let i=0;i<count;i++) indices[i]=i;
  return indices;
}

function chunkGeometry(source,triangles){
  const geometry=new T.BufferGeometry();
  for(const [name,attribute] of Object.entries(source.attributes)){
    const itemSize=attribute.itemSize;
    const values=new Float32Array(triangles.length*3*itemSize);
    let offset=0;
    for(const triangle of triangles){
      for(const vertex of triangle){
        for(let i=0;i<itemSize;i++) values[offset++]=attribute.getComponent(vertex,i);
      }
    }
    geometry.setAttribute(name,new T.BufferAttribute(values,itemSize,false));
  }
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function pointInTriangle2D(px,pz,a,b,c){
  const area=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
  if(Math.abs(area)<1e-7){
    // Vertical wall triangles project to a line; use distance to the longest edge.
    const edges=[[a,b],[b,c],[c,a]];
    let best=Infinity;
    for(const [p,q] of edges){
      const dx=q.x-p.x,dz=q.z-p.z,len2=dx*dx+dz*dz||1;
      const t=T.MathUtils.clamp(((px-p.x)*dx+(pz-p.z)*dz)/len2,0,1);
      best=Math.min(best,Math.hypot(px-(p.x+dx*t),pz-(p.z+dz*t)));
    }
    return best<.34;
  }
  const u=((b.z-a.z)*(px-a.x)-(b.x-a.x)*(pz-a.z))/area;
  const v=((c.z-b.z)*(px-b.x)-(c.x-b.x)*(pz-b.z))/area;
  const w=((a.z-c.z)*(px-c.x)-(a.x-c.x)*(pz-c.z))/area;
  return u>=-.08&&v>=-.08&&w>=-.08;
}

function deriveCollision(A,def,triangles){
  const W=A.W, cell=1.6, half=Math.ceil(def.bounds/cell);
  const solid=new Map(), floor=new Set();
  const key=(x,z)=>x+","+z;
  for(const tri of triangles){
    const [a,b,c]=tri.points;
    const yMin=Math.min(a.y,b.y,c.y),yMax=Math.max(a.y,b.y,c.y);
    const normal=tri.normal;
    const horizontal=Math.abs(normal.y)>.82;
    if(horizontal&&yMin>-.55&&yMax<.55){
      // Rasterize the authored ground floor (including huge floor sheets) so
      // patrol/spawn points stay inside the building footprint.
      const fx0=Math.max(-half,Math.floor(Math.min(a.x,b.x,c.x)/cell));
      const fx1=Math.min(half,Math.floor(Math.max(a.x,b.x,c.x)/cell));
      const fz0=Math.max(-half,Math.floor(Math.min(a.z,b.z,c.z)/cell));
      const fz1=Math.min(half,Math.floor(Math.max(a.z,b.z,c.z)/cell));
      for(let gx=fx0;gx<=fx1;gx++) for(let gz=fz0;gz<=fz1;gz++){
        if(pointInTriangle2D((gx+.5)*cell,(gz+.5)*cell,a,b,c)) floor.add(key(gx,gz));
      }
      continue;
    }
    if(yMax<.42||yMin>2.45) continue;
    if(horizontal&&yMax<.55) continue; // low thresholds
    const minX=Math.max(-half,Math.floor(Math.min(a.x,b.x,c.x)/cell));
    const maxX=Math.min(half,Math.floor(Math.max(a.x,b.x,c.x)/cell));
    const minZ=Math.max(-half,Math.floor(Math.min(a.z,b.z,c.z)/cell));
    const maxZ=Math.min(half,Math.floor(Math.max(a.z,b.z,c.z)/cell));
    if((maxX-minX+1)*(maxZ-minZ+1)>900) continue; // huge roof/terrain sheet
    const top=T.MathUtils.clamp(yMax,.72,3.4);
    const bottom=yMin<.55?0:Math.min(yMin,2.2);
    for(let gx=minX;gx<=maxX;gx++) for(let gz=minZ;gz<=maxZ;gz++){
      const px=(gx+.5)*cell,pz=(gz+.5)*cell;
      if(!pointInTriangle2D(px,pz,a,b,c)) continue;
      const old=solid.get(key(gx,gz));
      if(!old||top>old.top) solid.set(key(gx,gz),{gx,gz,top,bottom:Math.min(bottom,old?.bottom??bottom)});
    }
  }
  // Merge horizontal runs with matching heights. This keeps collision,
  // navigation and radar costs bounded while preserving doorway gaps.
  const rows=new Map();
  for(const item of solid.values()){
    const rowKey=item.gz+":"+Math.round(item.top*4)+":"+Math.round(item.bottom*4);
    if(!rows.has(rowKey)) rows.set(rowKey,[]);
    rows.get(rowKey).push(item);
  }
  for(const row of rows.values()){
    row.sort((a,b)=>a.gx-b.gx);
    let start=row[0],previous=row[0];
    const flush=()=>{
      W.colliders.push({
        minX:start.gx*cell,maxX:(previous.gx+1)*cell,
        minZ:start.gz*cell,maxZ:(start.gz+1)*cell,
        top:start.top,bottom:start.bottom,tag:"glb-map"
      });
    };
    for(let i=1;i<row.length;i++){
      if(row[i].gx===previous.gx+1){ previous=row[i]; continue; }
      flush(); start=previous=row[i];
    }
    flush();
  }
  return {solid,floor,cell};
}

function clearPoint(A,x,z,pad=1.05){ return A.isClear(x,z,pad); }

function chooseSpread(points,count,minDistance){
  const chosen=[];
  for(const point of points){
    if(chosen.length>=count) break;
    if(chosen.every(other=>Math.hypot(other.x-point.x,other.z-point.z)>=minDistance)) chosen.push(point);
  }
  return chosen;
}

function addBarrel(A,x,z,explosive=true){
  const W=A.W, group=new T.Group(); group.position.set(x,0,z); W.group.add(group);
  const mesh=new T.Mesh(
    A.cached("v1-barrel",()=>new T.CylinderGeometry(.34,.34,.96,18)),
    explosive?A.M.redBarrel:A.M.oliveBarrel
  );
  mesh.position.y=.48; mesh.castShadow=true; mesh.receiveShadow=true; group.add(mesh);
  for(const y of [.18,.48,.78]){
    const rib=new T.Mesh(A.cached("v1-barrel-rib",()=>new T.TorusGeometry(.345,.018,6,20)),A.M.darkSteel);
    rib.rotation.x=Math.PI/2; rib.position.y=y; group.add(rib);
  }
  const collider={minX:x-.38,maxX:x+.38,minZ:z-.38,maxZ:z+.38,top:.98,bottom:0,tag:"barrel"};
  W.colliders.push(collider); W.occluders.push(mesh);
  const barrel={group,mesh,pos:new T.Vector3(x,0,z),collider,alive:true,explosive,hp:22};
  mesh.userData.barrel=barrel; W.barrels.push(barrel);
  return barrel;
}

function addPbrCover(A,x,z,yaw){
  const W=A.W, group=new T.Group(); group.position.set(x,0,z); group.rotation.y=yaw; W.group.add(group);
  const crate=new T.Mesh(A.cached("v1-crate",()=>new T.BoxGeometry(1.7,1.05,1.05)),A.M.wood);
  crate.position.y=.53; crate.castShadow=true; crate.receiveShadow=true; group.add(crate);
  const cap=new T.Mesh(A.cached("v1-crate-cap",()=>new T.BoxGeometry(1.78,.1,1.12)),A.M.metalDark);
  cap.position.y=1.1; cap.castShadow=true; group.add(cap);
  const horizontal=Math.abs(Math.cos(yaw))>.7;
  const w=horizontal?1.78:1.12,d=horizontal?1.12:1.78;
  const collider={minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,top:1.14,bottom:0,tag:"pbr-cover"};
  W.colliders.push(collider); W.occluders.push(crate,cap);
}

export function installGlbMap(A,def){
  const W=A.W;
  const scene=prepared.get(def.id);
  if(!scene) throw new Error("Map "+def.id+" was not prepared before deploy");
  prepared.delete(def.id);

  const {meshes}=transformedMeshes(A,scene,def);
  const chunkSize=28, chunks=new Map(), collisionTriangles=[];
  const va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),edge1=new T.Vector3(),edge2=new T.Vector3();

  for(const {geometry,material} of meshes){
    const position=geometry.attributes.position, indices=triangleIndices(geometry);
    for(let i=0;i+2<indices.length;i+=3){
      const triangle=[indices[i],indices[i+1],indices[i+2]];
      va.fromBufferAttribute(position,triangle[0]);
      vb.fromBufferAttribute(position,triangle[1]);
      vc.fromBufferAttribute(position,triangle[2]);
      const cx=(va.x+vb.x+vc.x)/3,cz=(va.z+vb.z+vc.z)/3;
      const chunkKey=Math.floor(cx/chunkSize)+","+Math.floor(cz/chunkSize);
      if(!chunks.has(chunkKey)) chunks.set(chunkKey,{geometry,material,triangles:[]});
      // A material can span chunks; keep one bucket per source mesh/chunk.
      let bucket=chunks.get(chunkKey);
      if(bucket.geometry!==geometry){
        const alternateKey=chunkKey+":"+meshes.indexOf(meshes.find(m=>m.geometry===geometry));
        if(!chunks.has(alternateKey)) chunks.set(alternateKey,{geometry,material,triangles:[]});
        bucket=chunks.get(alternateKey);
      }
      bucket.triangles.push(triangle);
      edge1.subVectors(vb,va); edge2.subVectors(vc,va);
      const normal=new T.Vector3().crossVectors(edge1,edge2);
      if(normal.lengthSq()>1e-10) normal.normalize();
      collisionTriangles.push({
        points:[va.clone(),vb.clone(),vc.clone()],normal
      });
    }
  }

  const quality=A.mapQuality||"balanced";
  for(const bucket of chunks.values()){
    if(!bucket.triangles.length) continue;
    const geometry=chunkGeometry(bucket.geometry,bucket.triangles);
    const materials=Array.isArray(bucket.material)?bucket.material:[bucket.material];
    for(const material of materials){
      material.side=T.DoubleSide;
      material.envMapIntensity=Math.max(material.envMapIntensity||0,.55);
      material.userData.kind=material.userData.kind||"concrete";
      for(const value of Object.values(material)){
        if(value?.isTexture) value.anisotropy=4;
      }
    }
    const mesh=new T.Mesh(geometry,bucket.material);
    mesh.name=def.id+"-chunk";
    mesh.castShadow=quality!=="low";
    mesh.receiveShadow=true;
    mesh.frustumCulled=true;
    mesh.userData.noBatch=true;
    mesh.userData.bounds=geometry.boundingBox.clone();
    W.group.add(mesh);
    W.occluders.push(mesh);
  }
  for(const {geometry} of meshes) geometry.dispose();

  const {solid,floor,cell}=deriveCollision(A,def,collisionTriangles);
  A.buildColliderIndex?.();

  // Patrol/spawn points on a coarse clear grid, spread across the whole map.
  const onFloor=(x,z)=>{
    if(!floor.size) return true;
    const gx=Math.floor(x/cell),gz=Math.floor(z/cell);
    for(let dx=-1;dx<=1;dx++) for(let dz=-1;dz<=1;dz++)
      if(floor.has((gx+dx)+","+(gz+dz))) return true;
    return false;
  };
  const candidates=[];
  const step=4;
  for(let x=-def.bounds+5;x<=def.bounds-5;x+=step){
    for(let z=-def.bounds+5;z<=def.bounds-5;z+=step){
      const px=x+(((x*13+z*7)%5)-2)*.55,pz=z+(((x*5-z*11)%5)-2)*.55;
      if(onFloor(px,pz)&&clearPoint(A,px,pz,1.15)) candidates.push(new T.Vector3(px,0,pz));
    }
  }
  candidates.sort((a,b)=>{
    const score=p=>Math.min(Math.abs(p.x),Math.abs(p.z))+Math.hypot(p.x,p.z)*.12;
    return score(b)-score(a);
  });
  W.waypoints=chooseSpread(candidates,260,3.8);
  if(W.waypoints.length<12){
    for(let x=-def.bounds+4;x<=def.bounds-4&&W.waypoints.length<40;x+=4)
      for(let z=-def.bounds+4;z<=def.bounds-4&&W.waypoints.length<40;z+=4)
        if(onFloor(x,z)&&clearPoint(A,x,z,.8)) W.waypoints.push(new T.Vector3(x,0,z));
  }

  // Cover spots beside solid voxel boundaries, facing away from the obstacle.
  const coverCandidates=[];
  for(const item of solid.values()){
    if(item.top<.95) continue;
    const cx=(item.gx+.5)*cell,cz=(item.gz+.5)*cell;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const px=cx+dx*(cell/2+1.05),pz=cz+dz*(cell/2+1.05);
      if(onFloor(px,pz)&&clearPoint(A,px,pz,.62)) coverCandidates.push({pos:new T.Vector3(px,0,pz),nx:dx,nz:dz});
    }
  }
  coverCandidates.sort((a,b)=>(Math.sin(a.pos.x*12.9898+a.pos.z*78.233)-Math.sin(b.pos.x*12.9898+b.pos.z*78.233)));
  W.covers=[];
  for(const cover of coverCandidates){
    if(W.covers.length>=240) break;
    if(W.covers.every(other=>other.pos.distanceToSquared(cover.pos)>18)) W.covers.push(cover);
  }

  // Spawn near the authored hint, but only on a verified clear cell.
  const hint=def.spawnHint||def.spawn||[0,def.bounds-8,0];
  const spawnCandidates=[...W.waypoints].sort((a,b)=>{
    const da=Math.hypot(a.x-hint[0],a.z-hint[1]),db=Math.hypot(b.x-hint[0],b.z-hint[1]);
    return da-db;
  });
  const raycaster=new T.Raycaster();
  const spawnScore=p=>{
    if(!clearPoint(A,p.x,p.z,1.25)) return -Infinity;
    const dir=new T.Vector3(-p.x,0,-p.z);
    if(dir.lengthSq()<1) dir.set(0,0,-1);dir.normalize();
    raycaster.set(new T.Vector3(p.x,1.55,p.z),dir);raycaster.far=45;
    const hits=raycaster.intersectObjects(W.occluders,false);
    const view=hits.length?hits[0].distance:45;
    const hintDistance=Math.hypot(p.x-hint[0],p.z-hint[1]);
    return Math.min(view,28)*1.6-hintDistance*.55+(clearPoint(A,p.x,p.z,2.1)?6:0);
  };
  const spawn=[...spawnCandidates].sort((a,b)=>spawnScore(b)-spawnScore(a))[0]
    ||W.waypoints[0]||new T.Vector3(0,0,def.bounds-8);
  def.spawn=[spawn.x,spawn.z,Math.atan2(spawn.x,spawn.z)];

  // Gameplay props use the existing runtime PBR bank (concrete/wood/metal/
  // olive paint) and sit only on verified clear points away from spawn.
  const propPoints=chooseSpread(
    W.waypoints.filter(p=>p.distanceTo(spawn)>16).sort((a,b)=>Math.hypot(b.x,b.z)-Math.hypot(a.x,a.z)),
    14,13
  );
  const pickupTypes=["health","ammo","armor","ammo","health"];
  propPoints.slice(0,5).forEach((p,i)=>A.pickup(pickupTypes[i],p.x,p.z));
  propPoints.slice(5,10).forEach((p,i)=>addBarrel(A,p.x,p.z,i!==3));
  propPoints.slice(10,14).forEach((p,i)=>addPbrCover(A,p.x,p.z,i*Math.PI/2));
  A.buildColliderIndex?.();

  // Interior practical lights; renderer quality caps how many stay visible.
  const lampPoints=chooseSpread(W.waypoints.filter(p=>p.distanceTo(spawn)>8),6,18);
  lampPoints.forEach((p,i)=>{
    const lamp=new T.PointLight(i%2?0xffd9a8:0xcfe4ff,58,30,1.75);
    lamp.position.set(p.x,3.1,p.z);W.group.add(lamp);
    const bulb=new T.Mesh(A.cached("v1-lamp",()=>new T.SphereGeometry(.09,10,8)),
      new T.MeshBasicMaterial({color:i%2?0xffd9a8:0xcfe4ff,fog:false}));
    bulb.position.copy(lamp.position);W.group.add(bulb);
  });

  W.glbStats={
    chunks:chunks.size,
    colliders:W.colliders.length,
    waypoints:W.waypoints.length,
    covers:W.covers.length,
    triangles:collisionTriangles.length,floorCells:floor.size
  };
  return W.glbStats;
}
