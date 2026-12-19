// Materials, transforms and lifetime shared by the armory and the FPS.
import {THREE as T} from "./assets.js?v=patrol-20261219";

export function finishModel(root,id){
  const level=id.startsWith("map-"), seen=new Set();
  let count=0;
  root.traverse(o=>{
    if(!o.isMesh)return;
    if(!o.geometry.attributes.position?.count)throw new Error(id+" has an empty mesh");
    count++;
    o.frustumCulled=true;
    for(const m of [o.material].flat()){
      if(seen.has(m))continue;
      seen.add(m);
      for(const [slot,t] of Object.entries(m)){
        if(!t?.isTexture)continue;
        const color=["map","emissiveMap","specularColorMap","sheenColorMap"].includes(slot);
        t.colorSpace=color?T.SRGBColorSpace:T.LinearSRGBColorSpace;
        t.anisotropy=4;
      }
      if(!m.isMeshStandardMaterial)continue;
      // glTF defaults metallicFactor to 1 even for diffuse-only masonry.
      m.metalness=m.metalnessMap?Math.min(m.metalness??1,.72):level?0:Math.min(m.metalness??0,.32);
      m.roughness=m.roughnessMap?1:T.MathUtils.clamp(m.roughness??.8,level ? .78 : .45,.96);
      m.envMapIntensity=level ? .38 : .85;
      if(!m.map&&m.name!=="Default-Material"&&!/blood|xueji/i.test(m.name)){
        m.color.setHex(level?0xaaa69e:0x6c7378);
        m.roughness=.84;m.metalness=.08;
        if(o.geometry.attributes.uv){
          const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
          const ctx=canvas.getContext("2d");
          ctx.fillStyle="#eeeeea";ctx.fillRect(0,0,64,64);
          ctx.fillStyle="rgba(70,64,56,.13)";
          for(let i=0;i<600;i++)ctx.fillRect((i*73)%64,(i*41+(i>>4))%64,1,1);
          m.map=new T.CanvasTexture(canvas);m.map.flipY=false;
          m.map.colorSpace=T.SRGBColorSpace;m.map.wrapS=m.map.wrapT=T.RepeatWrapping;
        }
      }
    }
  });
  if(!count)throw new Error(id+" has no geometry");
  return root;
}

// Bake only after decoding normalized integer components. Writing world
// coordinates directly into quantized positions clips them to [-1, 1].
export function bakeGeometry(object,transform){
  const g=object.geometry.clone();
  for(const [name,a] of Object.entries(g.attributes)){
    if(a.array instanceof Float32Array&&!a.normalized)continue;
    const values=new Float32Array(a.count*a.itemSize);
    for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)
      values[i*a.itemSize+j]=a.getComponent(i,j);
    g.setAttribute(name,new T.BufferAttribute(values,a.itemSize));
  }
  g.applyMatrix4(object.matrixWorld);
  if(transform)g.applyMatrix4(transform);
  g.computeBoundingBox();g.computeBoundingSphere();
  return g;
}

export function disposeMaterials(materials){
  const textures=new Set(), images=new Set();
  for(const m of new Set(materials)){
    for(const t of Object.values(m))if(t?.isTexture)textures.add(t);
    m.dispose();
  }
  for(const t of textures){images.add(t.image);t.dispose();}
  for(const image of images)image?.close?.();
}

export function disposeSource(root,retained=new Set()){
  const discarded=new Set(),geometry=new Set();
  root.traverse(o=>{
    if(!o.isMesh)return;
    geometry.add(o.geometry);
    for(const m of [o.material].flat())if(!retained.has(m))discarded.add(m);
  });
  for(const g of geometry)g.dispose();
  disposeMaterials(discarded);
}
