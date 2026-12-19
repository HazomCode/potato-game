// Potato Arcade | BLACKLINE
import {icon,drawTitle,drawSector,createAssets,clamp} from "./assets.js?v=patrol-20261219";
import {loadCoast} from "./coast.js?v=coast1";
import {createRenderer} from "./renderer.js?v=coast1";
import {createEngine} from "./engine.js?v=npc1";
import {installEquipment} from "./equipment.js?v=npc1";
import {Snd} from "./audio.js?v=patrol-20261219";

const $=id=>document.getElementById(id);
const show=(id,visible)=>$(id).classList.toggle("hidden",!visible);
const read=(key,fallback)=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};
const save=(key,value)=>{try{localStorage.setItem(key,String(value));}catch{}};
let lang=read("hub_lang","ar")==="en"?"en":"ar";
const C=await fetch(new URL("../data/config.json?v=coast1",import.meta.url)).then(r=>{if(!r.ok)throw Error(r.status);return r.json();});
const text=()=>C.strings[lang];
const touch=matchMedia("(pointer:coarse)").matches||navigator.maxTouchPoints>0;
const pref="blackline.";
let quality=read(pref+"graphics",touch?"low":"balanced");
if(!Object.hasOwn(C.graphics,quality)) quality="balanced";
let sensitivity=clamp(+read(pref+"sensitivity",100),40,220);
let best=+read(pref+"best",0);
let squad=read(pref+"squad","on")!=="off";
let map=C.maps.findIndex(m=>m.id==="town"),difficulty=C.simulation.defaultDifficulty;
let game,V,P,G,input,WEAPONS,A;
let locked=false,loading=false,dragging=false,accumulator=0,last=0,activeTouch=touch;
const touches=new Map();
let touchMode=read(pref+"touch","auto"), assist=read(pref+"assist","yes");
function updateTouch(){
  activeTouch=touchMode==="auto"?touch:touchMode==="show";
  document.body.classList.toggle("touch",activeTouch);
  if(input){input.touch=activeTouch;input.assist=assist==="yes";}
}
$("touchMode").value=touchMode;
$("assist").value=assist;
$("touchMode").onchange=e=>{
  touchMode=e.target.value;save(pref+"touch",touchMode);updateTouch();localize();
};
$("assist").onchange=e=>{assist=e.target.value;save(pref+"assist",assist);updateTouch();};
updateTouch();
const STEP=1/C.simulation.hz;
Snd.setVolume(clamp(+read(pref+"volume",85),0,100)/100);
Snd.setEnabled(read(pref+"sound","on")==="on");

function fault(message){
  $("errBox").style.display="block";$("errBox").textContent=message;
}
function setIcon(id,name,label){
  const el=$(id); el.innerHTML=icon(name); el.setAttribute("aria-label",label); el.title=label;
}
function localize(){
  const l=text();
  document.documentElement.lang=lang;
  document.documentElement.dir=lang==="ar"?"rtl":"ltr";
  for(const el of document.querySelectorAll("[data-t]"))el.textContent=l[el.dataset.t].replace("{n}",C.waves.length);
  for(const el of document.querySelectorAll("[data-label]")){
    el.title=l[el.dataset.label];el.setAttribute("aria-label",el.title);
  }
  $("langBtn").textContent=lang==="ar"?"EN":"ع";
  $("range").textContent=C.hud.radarRange+" "+l.unit;
  $("controlsGrid").innerHTML=l[activeTouch?"touchKeys":"keys"].map(([k,v])=>
    '<div class="ctl">'+(activeTouch?icon(k):'<kbd>'+k+'</kbd>')+'<span>'+v+'</span></div>').join("");
  updateTools();refreshMenu();
}
function updateTools(){
  const l=text(),full=!!document.fullscreenElement;
  setIcon("soundBtn",Snd.enabled?"sound":"muted",Snd.enabled?l.mute:l.unmute);
  setIcon("fullBtn",full?"exit":"full",full?l.exit:l.full);
  $("soundBtn").setAttribute("aria-pressed",String(!Snd.enabled));
  $("qualityBtn").value=quality;
  $("sensOut").value=(sensitivity/100).toFixed(2);
  $("sensRange").value=sensitivity;
  $("volOut").value=$("volRange").value=Math.round(Snd.volume*100);
}
$("teamMode").onclick=()=>{squad=!squad;save(pref+"squad",squad?"on":"off");refreshMenu();};
let lastMap=-1;
function refreshMenu(){
  $("teamMode").querySelector("b").textContent=squad?text().squad:text().solo;
  $("teamMode").setAttribute("aria-pressed",String(squad));
  const l=text();
  if(map!==lastMap){drawSector($("poster"),C.maps[map],map);lastMap=map;}
  [...$("mapList").children].forEach((el,i)=>{
    el.classList.toggle("on",map===i); el.setAttribute("aria-pressed",String(map===i));
    el.querySelector("b").textContent=l.mapNames[i];
  });
  [...$("diffRow").children].forEach((el,i)=>{
    el.classList.toggle("on",difficulty===i); el.setAttribute("aria-pressed",String(difficulty===i));
    el.querySelector("b").textContent=l.diff[i];
  });
  $("sector").textContent=l.mapNames[map];
  $("sectorTime").textContent=l.mapTime[map];
  $("sectorType").textContent=l.mapSub[map];
  $("best").textContent=best.toLocaleString("en-US");
}
for(const el of document.querySelectorAll("[data-icon]"))el.innerHTML=icon(el.dataset.icon);
drawTitle($("wordmark"));
C.maps.forEach((def,i)=>{
  const b=document.createElement("button");
  b.className="mapCard";
  b.innerHTML='<canvas width="364" height="273"></canvas><b></b><i>'+icon("check")+'</i>';
  drawSector(b.firstChild,def,i,true);
  b.onclick=()=>{map=i;refreshMenu();};
  $("mapList").append(b);
});
C.difficulties.forEach((def,i)=>{
  const b=document.createElement("button");b.className="diffBtn";
  b.innerHTML='<span class="pips">'+'<i></i>'.repeat(i+1)+'</span><b></b>';
  b.onclick=()=>{difficulty=i;refreshMenu();};
  $("diffRow").append(b);
});
localize();
$("fullBtn").hidden=!document.fullscreenEnabled;
if(!document.fullscreenEnabled)show("fullBtn",false);
$("fullBtn").onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{show("fullBtn",false);}
};
document.addEventListener("fullscreenchange",updateTools);
$("langBtn").onclick=()=>{lang=lang==="ar"?"en":"ar";save("hub_lang",lang);localize();};
$("soundBtn").onclick=()=>{
  Snd.init(); Snd.setEnabled(!Snd.enabled);save(pref+"sound",Snd.enabled?"on":"off");updateTools();
};
function panel(settings){
  show("settings",settings);show("manual",!settings);
  $("dialog").showModal();
}
$("settingsBtn").onclick=()=>panel(true);
$("manualBtn").onclick=$("controlsBtn").onclick=()=>panel(false);
$("closeBtn").onclick=()=>$("dialog").close();
$("qualityBtn").onchange=e=>{
  quality=e.target.value; save(pref+"graphics",quality);V?.applyQuality(quality);
};
$("sensRange").oninput=e=>{
  sensitivity=+e.target.value;save(pref+"sensitivity",sensitivity);updateTools();
};
$("volRange").oninput=e=>{
  Snd.init();Snd.setVolume(+e.target.value/100);save(pref+"volume",e.target.value);updateTools();
};
document.addEventListener("pointerdown",()=>Snd.init(),{once:true,capture:true});
document.addEventListener("keydown",()=>Snd.init(),{once:true,capture:true});
document.addEventListener("click",e=>{
  if(e.target.closest("button")&&Snd.ctx) Snd.click(Snd.ctx.currentTime,1450,.23);
});
/* ============================== HUD ============================== */
function banner(main,sub){
  $("bannerMain").textContent=main; $("bannerSub").textContent=sub||"";
  G.bannerT=C.hud.bannerTime;
}
function toast(message){ $("toast").textContent=message; G.toastT=C.hud.toastTime; }
function killfeed(text,points){
  const f=$("killfeed"), d=document.createElement("div");
  const value=document.createElement("b");value.textContent=points;
  d.append(text+" ",value);
  f.prepend(d);
  while(f.children.length>4) f.lastChild.remove();
  [...f.children].forEach((c,i)=>c.style.opacity=1-i*.24);
  setTimeout(()=>{ d.style.transition="opacity .6s"; d.style.opacity=0;
    setTimeout(()=>d.remove(),650); },2600);
  updateScoreHUD();
}
function showHitmark(head,kill){
  const h=$("hitmark");
  h.className=kill?"kill":head?"head":"";
  G.hitmarkT=kill?.34:.18;
}
const roster=Array.from({length:C.squad.size},()=>{
  const row=document.createElement("div");
  row.innerHTML="<b></b><span><i></i></span><strong></strong>";
  $("squadVitals").appendChild(row);
  return row;
});
function updateRoster(){
  const l=text();
  $("squadVitals").hidden=!G.squad;
  if(!G.squad)return;
  roster.forEach((row,i)=>{
    const unit=game.allies[i];
    if(!unit)return;
    const hp=Math.ceil(unit.hp),state=lang+hp;
    if(row.dataset.state===state)return;
    row.dataset.state=state;row.classList.toggle("fallen",unit.dead);
    row.firstChild.textContent=l.teamNames[i]||"A"+(i+1);
    row.querySelector("i").style.transform="scaleX("+hp/unit.maxHp+")";
    row.lastChild.textContent=unit.dead?l.fallen:hp;
  });
}
function updateScoreHUD(){
  $("waveNum").innerHTML=G.wave+"<small>"+(G.endless?" ∞":" / "+G.totalWaves)+"</small>";
  $("scoreNum").textContent=G.score.toLocaleString("en-US");
  $("killNum").textContent=G.kills;
}
function refreshWeaponHUD(full){
  const w=WEAPONS[P.weapon];
  $("weaponName").textContent=text().weapons[P.weapon];
  $("fireMode").textContent=text().modes[P.weapon];
  $("ammoMag").textContent=w.melee?"∞":w.mag;
  $("ammoMag").className=!w.melee&&w.mag<=Math.ceil(w.magSize*.22)?"low":"";
  $("ammoReserve").textContent=w.throwable||w.melee?"":"/ "+w.ammo;
  const pips=$("magPips");
  const shown=Math.min(w.magSize,30);
  if(full||pips.children.length!==shown){
    pips.innerHTML="";
    for(let i=0;i<shown;i++) pips.appendChild(document.createElement("i"));
  }
  [...pips.children].forEach((el,i)=>el.className=i<w.mag?"":"spent");
  const slots=$("slots");
  if(!slots.children.length)
    WEAPONS.forEach((x,i)=>{
      if(x.unavailable)return;
      const d=document.createElement("div"); d.className="slot";d.dataset.slot=i;
      d.innerHTML="<span>"+((i+1)%10)+"</span><b>"+x.short+"</b>";
      slots.appendChild(d);
    });
  [...slots.children].forEach((el,i)=>el.classList.toggle("on",+el.dataset.slot===P.weapon));
}
let lastObjective="";
function updateHUD(dt){
  updateRoster();
  $("hpNum").textContent=Math.ceil(P.hp);
  $("hpNum").className=P.hp<C.player.lowHealth?"low":"";
  $("hpBar").className="bar"+(P.hp<C.player.lowHealth?" low":"");
  $("hpBar").firstElementChild.style.transform="scaleX("+clamp(P.hp/C.player.health,0,1)+")";
  $("armorBar").firstElementChild.style.transform="scaleX("+clamp(P.armor/C.player.maxArmor,0,1)+")";
  $("armorNum").textContent="▦ "+Math.round(P.armor);

  const l=text();
  $("stance").textContent=P.mantle?l.mantle:P.slideT>0?l.slide:P.sprinting?l.sprint:P.crouch?l.duck:!P.grounded?l.air:"";
  const left=game.enemies.filter(e=>!e.dead).length+G.spawnQueue.length;
  $("hostilesLeft").textContent=left;
  const obj=G.intermission>0?l.next+" <b>"+Math.ceil(G.intermission)+"</b>":l.remaining+" <b>"+left+"</b>";
  if(obj!==lastObjective){ lastObjective=obj; $("objective").innerHTML=obj; }
  G.dmgFlash=Math.max(0,G.dmgFlash-dt*2.2);
  $("damageFlash").style.opacity=G.dmgFlash*.92;
  $("lowHp").style.opacity=P.hp<C.player.lowHealth&&P.hp>0?.55+Math.sin(G.time*5)*.2:0;
  if(G.hitmarkT>0){ G.hitmarkT-=dt; $("hitmark").style.opacity=clamp(G.hitmarkT*5,0,1); }
  else $("hitmark").style.opacity=0;
  if(G.dmgDirT>0){
    G.dmgDirT-=dt;
    const d=$("dmgDir");
    d.style.opacity=clamp(G.dmgDirT,0,1);
    d.style.transform="rotate("+(-(G.dmgAngle||0))+"rad)";
  } else $("dmgDir").style.opacity=0;
  if(G.bannerT>0){
    G.bannerT-=dt;
    const t=G.bannerT*2.6/C.hud.bannerTime;
    $("banner").style.opacity=t>2.25?(2.6-t)/.35:clamp(t/.55,0,1);
    $("banner").style.transform="translateY("+(t>2.25?(2.6-t)*26:0)+"px)";
  } else $("banner").style.opacity=0;
  if(G.toastT>0){ G.toastT-=dt; $("toast").style.opacity=clamp(G.toastT/.4,0,1); }
  else $("toast").style.opacity=0;
}
$("zoomLevel").onclick=()=>{if(playing())game.changeZoom();};

// Input is cleared at each state transition, including interrupted gestures.
function clearInput(){
  touches.clear();dragging=false;
  if(!input)return;
  Object.assign(input,{fire:false,firePressed:false,keys:{},jumpQueued:false,stickX:0,stickY:0,touchSprint:false});
  P.adsHeld=false; P.crouchToggle=false; P.trigger=0;
  $("stickBase").removeAttribute("style");$("stickNub").removeAttribute("style");
  document.querySelectorAll(".tBtn").forEach(b=>b.classList.remove("down"));
}
function enter(state){
  expandPlan(false);
  clearInput();
  document.body.dataset.state=state;
  if(G)G.state=state;
  show("menu",state==="menu"); show("end",state==="ended");show("pause",state==="paused");
  show("touch",state==="playing"&&activeTouch);show("hud",state==="playing");
  if(state!=="playing"){
    document.exitPointerLock?.();show("scope",false);
    $("lowHp").style.opacity=$("damageFlash").style.opacity=0;
    Snd.wind(0);
  }else{
    Snd.wind(C.maps[map].wind);
    accumulator=0;last=performance.now();
  }
}
function endGame(win){
  if(G.state!=="playing")return;
  enter("ended");Snd.sting(win);
  const l=text();
  best=Math.max(best,G.score);save(pref+"best",best);
  $("endTitle").textContent=win?l.win:l.loss;
  $("endTitle").style.color=win?"var(--accent)":"var(--red)";
  $("endLede").textContent=(win?l.won:l.lost).replace("{n}",G.wave);
  const time=Math.floor(G.time/60)+":"+String(Math.floor(G.time%60)).padStart(2,"0");
  const acc=G.shots?Math.round(G.hits/G.shots*100):0;
  $("endStats").innerHTML=[
    [l.score,G.score.toLocaleString("en-US")],[l.wave,G.wave+(G.endless?" ∞":" / "+G.totalWaves)],
    [l.kills,G.kills],[l.headshots,G.headshots],[l.accuracy,acc+"%"],[l.time,time]
  ].map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join("");
  show("endlessBtn",win);$("againBtn").classList.toggle("primary",!win);
}
function pauseGame(){
  if(G?.state!=="playing"||loading)return;
  enter("paused");
  $("pauseLede").textContent=[text().mapNames[map],text().wave+" "+G.wave,text().score+" "+G.score].join(" · ");
}
function lockPointer(){
  if(activeTouch||locked||!$("stage").requestPointerLock)return;
  try{$("stage").requestPointerLock()?.catch(()=>{if(playing()&&!locked)toast(text().drag);});}
  catch{if(playing())toast(text().drag);}
}
document.addEventListener("pointerlockchange",()=>{
  const was=locked;
  locked=document.pointerLockElement===$("stage");
  if(was&&!locked)pauseGame();
});
function look(dx,dy,scale){
  const base=V.camera.aspect<.8?C.controls.portraitFov:C.controls.hipFov;
  const f=scale*sensitivity/100*clamp(Math.tan(V.camera.fov*Math.PI/360)/Math.tan(base*Math.PI/360),.12,1.14);
  P.yaw-=dx*f; P.pitch=clamp(P.pitch-dy*f,-C.controls.maxPitch,C.controls.maxPitch);
  P.swayX=clamp(P.swayX-dx*.00006,-.035,.035);
  P.swayY=clamp(P.swayY+dy*.00005,-.028,.028);
}
function press(){input.fire=true;input.firePressed=true;}
function cycle(n=1){
  for(let i=1;i<=WEAPONS.length;i++){
    const k=(P.weapon+n*i+WEAPONS.length)%WEAPONS.length,w=WEAPONS[k];
    if(!w.unavailable&&(!w.throwable||w.mag)){game.switchWeapon(k);return;}
  }
}
function playing(){return G?.state==="playing"&&!loading;}
document.addEventListener("mousemove",e=>{
  if(playing()&&!activeTouch&&(locked||dragging))look(e.movementX,e.movementY,locked?C.controls.mouse:C.controls.fallbackSensitivity);
});
$("stage").addEventListener("mousedown",e=>{
  if(!playing()||activeTouch||e.sourceCapabilities?.firesTouchEvents)return;
  dragging=true;
  if(e.button===0){if(!locked)lockPointer();press();}
  if(e.button===2) P.adsHeld=true;
});
document.addEventListener("mouseup",e=>{
  if(!input)return;
  dragging=false;if(e.button===0)input.fire=false;
  if(e.button===2)P.adsHeld=false;
});
document.addEventListener("contextmenu",e=>{if(playing())e.preventDefault();});
let nextZoom=0;
document.addEventListener("wheel",e=>{
  if(!playing()||!e.deltaY)return;
  if(WEAPONS[P.weapon].scope&&P.adsHeld){
    if(performance.now()>=nextZoom&&game.changeZoom())nextZoom=performance.now()+220;
  }else cycle(Math.sign(e.deltaY));
},{passive:true});
function expandPlan(open){
  const canvas=$("radar");
  if(canvas.classList.contains("expanded")===open)return;
  canvas.classList.toggle("expanded",open);canvas.setAttribute("aria-pressed",String(open));
  canvas.width=canvas.height=open?900:296;
  $("radarTag").hidden=open;
}
const togglePlan=()=>{if(playing())expandPlan(!$("radar").classList.contains("expanded"));};
$("radar").onclick=togglePlan;
document.addEventListener("keydown",e=>{
  if(loading||$("dialog").open||e.repeat)return;
  if(e.code==="Tab"&&playing()){e.preventDefault();togglePlan();return;}
  if(e.code==="KeyM"){
    $("soundBtn").click();
    if(playing()) toast(text().volumeLabel+" "+(Snd.enabled?"✓":"×"));
    return;
  }
  if(!playing()){
    if(G?.state==="paused"&&e.code==="KeyP")$("resumeBtn").click();
    else if(document.body.dataset.state==="menu"&&e.code==="Enter"&&!e.target.closest("button,a"))startGame();
    return;
  }
  if(["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Tab"].includes(e.code))e.preventDefault();
  input.keys[e.code]=true;
  switch(e.code){
    case "Digit1":case "Digit2":case "Digit3":case "Digit4":case "Digit5":case "Digit6":case "Digit7":case "Digit8":case "Digit9":case "Digit0": game.switchWeapon((+e.code.slice(-1)+9)%10);break;
    case "KeyQ":cycle();break;
    case "KeyZ":game.changeZoom();break;
    case "KeyF":press();break;
    case "KeyE":P.adsHeld=true;break;
    case "KeyR":game.startReload();break;
    case "KeyP":case "Escape":pauseGame();break;
    case "Space":input.jumpQueued=true;break;
  }
});
document.addEventListener("keyup",e=>{
  if(!input)return;
  input.keys[e.code]=false;
  if(e.code==="KeyF") input.fire=false;
  if(e.code==="KeyE") P.adsHeld=false;
});
window.addEventListener("blur",pauseGame);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseGame();});

// Pointer capture lets the same thumb steer while holding the trigger.
function touchDown(e){
  if(!playing()||touchMode==="hide"||(e.pointerType==="mouse"&&!activeTouch))return;
  e.preventDefault();
  if(!activeTouch){activeTouch=input.touch=true;show("touch",true);document.body.classList.add("touch");}
  const x=e.clientX,y=e.clientY;
  let kind=e.target.closest(".tBtn")?.id;
  if(!kind) kind=x<innerWidth*.44&&![...touches.values()].some(t=>t.kind==="stick")?"stick":"look";
  e.currentTarget.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,{x,y,kind});
  switch(kind){
    case "stick":$("stickBase").style.left=x-56+"px";$("stickBase").style.top=y-56+"px";break;
    case "tFire":press();break;
    case "tAds":P.adsHeld=!P.adsHeld;break;
    case "tJump":input.jumpQueued=true;break;
    case "tReload":game.startReload();break;
    case "tWeapon":cycle();break;
    case "tCrouch":P.crouchToggle=!P.crouchToggle;break;
  }
}
$("stage").addEventListener("pointerdown",touchDown);
document.querySelectorAll(".tBtn").forEach(b=>b.addEventListener("pointerdown",touchDown));
document.addEventListener("pointermove",e=>{
  const t=touches.get(e.pointerId);
  if(!t||!playing())return;
  const x=e.clientX,y=e.clientY,dx=x-t.x,dy=y-t.y;
  if(t.kind==="stick"){
    const max=C.controls.stickRadius,d=Math.hypot(dx,dy);
    input.stickX=dx/Math.max(d,max);input.stickY=-dy/Math.max(d,max);
    input.touchSprint=d>max*.92&&input.stickY>.45;
    $("stickNub").style.transform="translate("+input.stickX*max+"px,"+(-input.stickY*max)+"px)";
  }else if(t.kind==="look"||t.kind==="tFire"){
    look(dx,dy,C.controls.touch);t.x=x;t.y=y;
  }
});
function touchUp(e){
  const t=touches.get(e.pointerId);if(!t)return;
  touches.delete(e.pointerId);
  if(t.kind==="stick"){
    input.stickX=input.stickY=0;input.touchSprint=false;
    $("stickBase").removeAttribute("style");$("stickNub").removeAttribute("style");
  }
  if(t.kind==="tFire")input.fire=false;
}
for(const event of ["pointerup","pointercancel","lostpointercapture"]) document.addEventListener(event,touchUp);

function setLoading(progress,label){
  const bar=document.querySelector("#loadBar i");
  if(bar){ bar.style.animation="none";bar.style.width=Math.round(clamp(progress,0,1)*100)+"%"; }
  const status=document.querySelector("#loading .s");
  if(status) status.textContent=label||text().loading;
}
async function initialize(){
  A=createAssets(C);
  await installEquipment(A,C,(progress,id)=>setLoading(.08+progress*.42,text().loading+" · "+id.toUpperCase()));
  V=createRenderer(C,A,$,quality,text);
  game=createEngine(C,A,V,{text,toast,banner,killfeed,showHitmark,refreshWeaponHUD,updateScoreHUD,endGame});
  ({G,P,input,WEAPONS}=game);
  V.renderer.domElement.addEventListener("webglcontextlost",e=>{e.preventDefault();pauseGame();fault(text().recovery);});
}
async function startGame(event){
  if(loading)return;
  loading=true;Snd.init();
  updateTouch();
  if(touchMode==="auto"&&event?.pointerType)activeTouch=event.pointerType!=="mouse";
  lockPointer();
  document.body.classList.toggle("touch",activeTouch);
  $("errBox").style.display="none";
  show("loading",true);
  try{

    setLoading(.04);
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    if(!game)await initialize();
    const def=C.maps[map];
    if(def.id==="town")await loadCoast(A.W);
    if(def.glb){
      setLoading(.55,text().loading+" · "+text().mapNames[map]);
      await A.prepareMap(def,progress=>setLoading(.55+progress*.38,text().loading+" · "+text().mapNames[map]+" "+Math.round(progress*100)+"%"));
    }else setLoading(.9);
    // Restore menu choices on a replay and after a keyboard/touch change.
    V.applyQuality(quality);
    setLoading(.97);
    input.touch=activeTouch;input.assist=assist==="yes";
    $("killfeed").replaceChildren();
    game.deploy(map,difficulty,squad);
    enter("playing");
    toast(activeTouch?text().touchHint:locked?text().hint:text().drag);
    A.preloadArsenal?.();
    updateHUD(0); V.draw(game,0);
    last=performance.now();
  }catch(e){
    game?.clearSession();V?.clearMap();enter("menu");fault(e.message);console.error(e);
  }finally{
    loading=false;show("loading",false);
  }
}
$("deployBtn").onclick=$("restartBtn").onclick=$("againBtn").onclick=startGame;
$("resumeBtn").onclick=()=>{enter("playing");lockPointer();};
$("endlessBtn").onclick=()=>{enter("playing");game.endless();lockPointer();};
$("menuBtn").onclick=$("quitBtn").onclick=()=>{
  enter("menu");game.clearSession();V.clearMap();refreshMenu();
  document.documentElement.style.removeProperty("--accent");
};
$("pauseBtn").onclick=pauseGame;
function frame(now){
  window.__BLACKLINE__={get game(){return game;},get renderer(){return V;},get assets(){return A;},get config(){return C;},startGame};
requestAnimationFrame(frame);
  if(!playing())return;
  const dt=clamp((now-last)/1000,0,STEP*C.simulation.maxSteps);
  last=now;accumulator+=dt;
  try{
    while(accumulator>=STEP&&playing()){
      game.tick(STEP);accumulator-=STEP;
    }
    if(!playing())return;
    updateHUD(dt);
    if(activeTouch){
      $("tAds").classList.toggle("down",P.adsHeld);
      $("tCrouch").classList.toggle("down",P.crouchToggle);
    }
    V.draw(game,dt);
  }catch(e){pauseGame();fault(e.message);console.error(e);}
}
window.__BLACKLINE__={get game(){return game;},get renderer(){return V;},get assets(){return A;},get config(){return C;},startGame};
requestAnimationFrame(frame);
