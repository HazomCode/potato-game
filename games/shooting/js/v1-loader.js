// BLACKLINE V1 optimized-model loader.
//
// GitHub snapshot publishing is text-only, so optimized GLBs ship as base64
// text. Only the requested model/map is fetched; in-flight fetches are shared. Parsed
// equipment is cached separately. HTTP caching handles repeat deployments.
import {THREE as T} from "./assets.js?v=patrol-20261219";

import {finishModel,disposeSource} from "./model-assets.js?v=patrol-20261219";

export const V1_VERSION = "v2-20261219";
const buffers = new Map();

export function optimizedModelUrl(id){
  return new URL("../models/optimized/"+id+".glb.b64?v="+V1_VERSION,import.meta.url).href;
}

function decodeBase64(text){
  const clean=text.replace(/\s+/g,"");
  const binary=atob(clean);
  const bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
  return bytes.buffer;
}

export function loadModelBuffer(id,onProgress){
  if(!buffers.has(id)){
    const request=(async()=>{
      const response=await fetch(optimizedModelUrl(id),{signal:globalThis.AbortSignal?.timeout?.(30000)});
      if(!response.ok) throw new Error("BLACKLINE model "+id+" unavailable ("+response.status+")");
      const total=Number(response.headers.get("content-length"))||0;
      let text="";
      if(response.body?.getReader){
        const reader=response.body.getReader(), decoder=new TextDecoder();
        let received=0;
        for(;;){
          const {done,value}=await reader.read();
          if(done) break;
          received+=value.byteLength;
          text+=decoder.decode(value,{stream:true});
          if(onProgress) onProgress(total?Math.min(.98,received/total):0,received,total);
        }
        text+=decoder.decode();
      }else{
        text=await response.text();
      }
      if(onProgress) onProgress(1,text.length,total||text.length);
      return decodeBase64(text);
    })().catch(error=>{ buffers.delete(id); throw error; });
    buffers.set(id,request);
  }else if(onProgress){
    buffers.get(id).then(()=>onProgress(1,1,1),()=>{});
  }
  return buffers.get(id);
}

export async function parseOptimizedModel(id,onProgress){
  const request=loadModelBuffer(id,onProgress);
  let scene;
  try{
    const buffer=await request;
    const header=new DataView(buffer);
    if(buffer.byteLength<20||header.getUint32(0,true)!==0x46546c67||
       header.getUint32(4,true)!==2||header.getUint32(8,true)!==buffer.byteLength)
      throw new Error("Invalid or truncated GLB");
    const manager=new T.LoadingManager();
    manager.onError=()=>console.warn("BLACKLINE texture failed in",id);
    const loader=new T.GLTFLoader(manager);
    ({scene}=await loader.parseAsync(buffer,new URL("../models/optimized/",import.meta.url).href));
    return finishModel(scene,id);
  }catch(error){
    if(scene)disposeSource(scene);
    throw new Error("Cannot load "+id+" ("+error.message+")",{cause:error});
  }finally{
    if(buffers.get(id)===request)buffers.delete(id);
  }
}

export function hasModelBuffer(id){ return buffers.has(id); }
