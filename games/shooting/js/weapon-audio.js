import {clips} from "../audio/weapons/manifest.js?v=patrol-20261219";

export function weaponAudio(sound){
  const cache=new Map(),ctx=sound.ctx;
  async function load(key,path){
    try{
      const res=await fetch(new URL("../audio/weapons/"+path,import.meta.url),{cache:"no-cache"});
      if(!res.ok)return;
      cache.set(key,await ctx.decodeAudioData(await res.arrayBuffer()));
    }catch{/* The original live synth handles offline or unsupported files. */}
  }
  const pending=[];
  for(const [id,spec] of Object.entries(clips))for(const event of ["fire","reload"]){
    if(spec[event])pending.push(load(id+"/"+event,spec[event]));
  }
  function play(kind,event,volume=1,pan=0){
    const id=kind==="enemy"?"ak":kind;
    const buffer=cache.get(id+"/"+event);
    if(!buffer)return false;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;
    gain.gain.value=volume*(clips[id].gain??1);
    source.connect(gain);gain.connect(sound.out(pan));source.start();
    return true;
  }
  return {ready:Promise.all(pending),play};
}
