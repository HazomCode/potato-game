// Headless DOM for the existing Canvas compatibility renderer. No GL mock.
import fs from "node:fs";
import {createRequire} from "node:module";
const {createCanvas,loadImage}=createRequire(import.meta.url)("@napi-rs/canvas");
const fetchBlob=globalThis.fetch;
const elements=new Map();
const noop=()=>{};
Object.assign(globalThis,{
  window:globalThis,self:globalThis,innerWidth:960,innerHeight:540,devicePixelRatio:1,
  matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}},
  createImageBitmap:async blob=>loadImage(Buffer.from(await blob.arrayBuffer())),
  fetch:async(url,...args)=>{
    const href=String(url.url||url);
    if(!href.startsWith("file:"))return fetchBlob(url,...args);
    if(process.env.MISSING&&/runtime|\.glb/.test(href))return new Response("404",{status:404});
    return new Response(fs.readFileSync(new URL(href)));
  },
  document:{
    documentElement:{style:{setProperty:noop}},
    createElement(){
      const canvas=Object.assign(createCanvas(32,32),{style:{},appendChild:noop}),context=canvas.getContext.bind(canvas);
      canvas.getContext=k=>k==="2d"?context(k):null;
      return canvas;
    }
  }
});
export function $(id){
  if(!elements.has(id))elements.set(id,Object.assign(createCanvas(256,256),{
    style:{setProperty:noop},classList:{toggle:noop},appendChild:noop,clientWidth:960,clientHeight:540
  }));
  return elements.get(id);
}
