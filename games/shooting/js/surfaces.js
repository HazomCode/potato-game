// Each runtime sheet contains 3 x 2 tiles in the order below. Crop once so
// Three can repeat the tiles independently without sampling adjacent surfaces.
import {THREE as T} from "./assets.js?v=patrol-20261219";

const tiles=["gunmetal","walnut","olive-paint","desert-fabric","rubber","concrete"];
async function sheet(channel){
  const url=new URL("../textures/runtime/"+channel+".jpg?v=v2-20261219",import.meta.url);
  if(typeof createImageBitmap!=="function")return new T.ImageLoader().loadAsync(url.href);
  const response=await fetch(url,{signal:globalThis.AbortSignal?.timeout?.(15000)});
  if(!response.ok)throw new Error(channel+" texture unavailable ("+response.status+")");
  return createImageBitmap(await response.blob(),{colorSpaceConversion:"none"});
}

function crop(source,index,color,columns=3){
  const size=source.width/columns;
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext("2d");
  ctx.drawImage(source,(index%columns)*size,Math.floor(index/columns)*size,size,size,0,0,size,size);
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=4;
  map.colorSpace=color?T.SRGBColorSpace:T.LinearSRGBColorSpace;
  return map;
}

export async function loadSurfaces(){
  const sheets=await Promise.allSettled(["basecolor","normal-gl","orm"].map(sheet));
  const images=sheets.map(entry=>entry.value);
  const created=[];
  try{
    for(const entry of sheets)if(entry.status==="rejected")throw entry.reason;
    if(images.some(image=>image.width!==1536||image.height!==1024))throw new Error("Unexpected surface sheet size");
    return Object.fromEntries(tiles.map((name,index)=>{
      const [map,normalMap,orm]=images.map((image,i)=>{const t=crop(image,index,i===0);created.push(t);return t;});
      return [name,{map,normalMap,roughnessMap:orm,metalnessMap:orm,aoMap:orm}];
    }));
  }catch(error){
    for(const t of created)t.dispose();
    // The original generated materials are still available if a download fails.
    console.warn("BLACKLINE using built-in surfaces",error);
    return null;
  }finally{
    for(const image of images)image?.close?.();
  }
}

export function applySurfaces({M,GM},cloth,surfaces){
  if(!surfaces)return;
  // Keep the shared materials, tint variants and world-space UV scale.
  function finish(material,key,color=0xffffff,strength=.8){
    Object.assign(material,surfaces[key],{bumpMap:null,roughness:1,metalness:key==="gunmetal" ? .68 : .35,aoMapIntensity:.72});
    material.color.setHex(color);
    material.normalScale.setScalar(strength);
    material.needsUpdate=true;
  }
  finish(M.concrete,"concrete");
  finish(M.concreteDark,"concrete",0x989b9f);
  finish(M.metal,"gunmetal");
  finish(M.metalDark,"gunmetal",0x999fa4);
  finish(M.wood,"walnut");
  finish(M.tire,"rubber");
  finish(M.oliveBarrel,"olive-paint");
  finish(cloth.fabric,"desert-fabric",0xadaea2);
  finish(cloth.leather,"desert-fabric",0x666f69,.55);
  finish(cloth.dark,"rubber");

  // The fallback rifle and procedural props share this material bank.
  if(GM){
    finish(GM.metal,"gunmetal",0xb2b4b6);
    finish(GM.dark,"gunmetal",0x777b7e);
    finish(GM.steel,"gunmetal");
    finish(GM.wood,"walnut");
    finish(GM.glove,"rubber");
    finish(GM.sleeve,"desert-fabric",0x717f79);
    finish(GM.tan,"desert-fabric",0xbeb8b3);
    finish(GM.olive,"olive-paint");
  }
}

// Four environmental finishes are packed separately from the equipment atlas.
export async function loadTerrain({M}){
  const result=await Promise.allSettled(["terrain","terrain-n"].map(sheet));
  try{
    if(result.some(r=>!r.value||r.value.width!==1024||r.value.height!==1024)){
      console.warn("BLACKLINE using built-in terrain");
      return;
    }
    for(const [index,names] of [["asphalt","roofTar"],["snow","snowCap"],["plaster"],["sandbag","sandbagSnow"]].entries()){
      const [map,normalMap]=result.map(({value},i)=>crop(value,index,!i,2));
      for(const name of names){
        const m=M[name];
        Object.assign(m,{map,normalMap,bumpMap:null});
        m.normalScale.setScalar(index===1?1.4:.82);
        if(index===3)m.vertexColors=true;
        m.needsUpdate=true;
      }
    }
    M.snow.userData.texScale=4.2;
    M.asphalt.userData.texScale=4.8;
    M.plaster.userData.texScale=3.8;
  }finally{
    for(const r of result)r.value?.close?.();
  }
}
