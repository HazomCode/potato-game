import fs from "node:fs";
import assert from "node:assert/strict";
import {clips} from "../audio/weapons/manifest.js?v=patrol-20261219";
import {weaponAudio} from "../js/weapon-audio.js?v=patrol-20261219";
const config=JSON.parse(fs.readFileSync(new URL("../data/config.json",import.meta.url)));
let started=0;
const ctx={
  decodeAudioData:async data=>({data}),
  createGain:()=>({gain:{},connect(){}}),
  createBufferSource:()=>({connect(){},start(){started++;}})
};
const sound={ctx,out:()=>({})};
globalThis.fetch=async url=>new Response(fs.readFileSync(url));
const bank=weaponAudio(sound);
assert.equal(bank.play("pistol","fire"),false);
await bank.ready;
for(const {id} of config.weapons){
  const path=clips[id].fire;
  const wav=fs.readFileSync(new URL("../audio/weapons/"+path,import.meta.url));
  assert.equal(wav.toString("ascii",0,4),"RIFF");
  assert.equal(wav.toString("ascii",8,12),"WAVE");
  assert.equal(wav.readUInt32LE(4),wav.length-8);
  assert.equal(wav.readUInt32LE(40),wav.length-44);
  assert.ok(bank.play(id,"fire"));
}
assert.equal(started,config.weapons.length);
assert.ok(bank.play("enemy","fire"));
globalThis.fetch=async()=>new Response(null,{status:404});
const offline=weaponAudio(sound);
await offline.ready;
assert.equal(offline.play("ar","fire"),false);
console.log(started,"sample events, offline fallback passed");
