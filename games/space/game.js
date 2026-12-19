"use strict";
/* ================= مقاتل الفضاء — Space Shooter ================= */
var W = 480, H = 720;
var canvas = document.getElementById("game");
var ctx = canvas.getContext("2d");
function $(id){ return document.getElementById(id); }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function rand(a,b){ return a + Math.random()*(b-a); }
function irand(a,b){ return Math.floor(rand(a,b+1)); }
function dist2(x1,y1,x2,y2){ var dx=x2-x1, dy=y2-y1; return dx*dx+dy*dy; }
function fmt(n){ return Math.round(n).toLocaleString("en-US"); }
function fmtTime(s){ var m=Math.floor(s/60), ss=Math.floor(s%60); return m+":"+(ss<10?"0":"")+ss; }
function pick(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

/* ---------- الصعوبات ---------- */
var DIFFS = {
  easy:      { label:"سهل",   hp:.7,  speed:.82, fireGap:1.55, bullet:.85,  lives:5, score:1,   count:.8,  revenge:false },
  normal:    { label:"متوسط", hp:1,   speed:1,   fireGap:1,    bullet:1,    lives:4, score:1.5, count:1,   revenge:false },
  hard:      { label:"صعب",   hp:1.35,speed:1.16,fireGap:.76,  bullet:1.16, lives:3, score:2.5, count:1.2, revenge:false },
  nightmare: { label:"كابوس", hp:1.7, speed:1.32,fireGap:.58,  bullet:1.34, lives:3, score:4,   count:1.42,revenge:true  }
};
var diffKey = "normal";

var ENEMIES = {
  scout:    { sprite:1, hp:2,  r:18, score:100, color:"#ff5844", drop:.03 },
  weaver:   { sprite:2, hp:3,  r:19, score:150, color:"#db86ff", drop:.04 },
  gunner:   { sprite:3, hp:5,  r:23, score:250, color:"#ff923c", drop:.11 },
  kamikaze: { sprite:4, hp:2,  r:16, score:200, color:"#ffe234", drop:.05 },
  phantom:  { sprite:5, hp:4,  r:20, score:350, color:"#2dd4bf", drop:.14 },
  tank:     { sprite:6, hp:20, r:36, score:600, color:"#ff5050", drop:1 },
  sniper:   { sprite:7, hp:6,  r:22, score:380, color:"#ff4eac", drop:.17 },
  spinner:  { sprite:8, hp:8,  r:24, score:420, color:"#a2fd42", drop:.20 }
};
/* ---------- القوى ---------- */
var POWERS = {
  spread:   { name:"انتشار", color:"#38bdf8", dur:14 },
  shield:   { name:"درع",  color:"#34d399", dur:0 },
  missiles: { name:"صواريخ", color:"#f472b6", dur:14 },
  magnet:   { name:"مغناطيس", color:"#fbbf24", dur:16 },
  heal:     { name:"إصلاح",  color:"#fb7185", dur:0 },
  bomb:     { name:"قنبلة",   color:"#a78bfa", dur:0 }
};
var BOSS_NAMES = ["عين الرماد","ملكة الحطام","المذنّب الأسود","حارس الفراغ"];

(function buildDifficulties(){
  var dg = $("diff-grid");
  Object.keys(DIFFS).forEach(function(key,i){
    var button = document.createElement("button");
    button.className = "diff-btn";
    button.dataset.diff = key;
    button.setAttribute("aria-pressed", String(key === diffKey));
    button.innerHTML = '<span class="level" aria-hidden="true">' + '<i></i>'.repeat(i+1)
      + '<i class="empty"></i>'.repeat(3-i) + '</span>' + DIFFS[key].label;
    button.onclick = function(){
      diffKey = key;
      for(var b of dg.children) b.setAttribute("aria-pressed",String(b === button));
      sfx("ui");
    };
    dg.appendChild(button);
  });
})();
/* ---------- الصوت ---------- */
var audioCtx = null, soundOn = true, lastShootSfx = 0;
function ensureAudio(){
  if(!audioCtx){
    try{ audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ audioCtx = null; }
  }
  if(audioCtx && audioCtx.state === "suspended") audioCtx.resume();
}
function tone(freq, dur, type, vol, slideTo, delay){
  if(!soundOn || !audioCtx) return;
  var t = audioCtx.currentTime + (delay||0);
  var o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type||"square"; o.frequency.setValueAtTime(freq, t);
  if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo), t+dur);
  g.gain.setValueAtTime(vol||.06, t);
  g.gain.exponentialRampToValueAtTime(.0001, t+dur);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(t); o.stop(t+dur+.02);
}
function noiseBurst(dur, vol, low){
  if(!soundOn || !audioCtx) return;
  var n = Math.floor(audioCtx.sampleRate * dur);
  var buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
  var d = buf.getChannelData(0);
  for(var i=0;i<n;i++) d[i] = (Math.random()*2-1) * (1 - i/n);
  var src = audioCtx.createBufferSource(); src.buffer = buf;
  var f = audioCtx.createBiquadFilter(); f.type="lowpass"; f.frequency.value = low||900;
  var g = audioCtx.createGain(); g.gain.value = vol||.16;
  src.connect(f); f.connect(g); g.connect(audioCtx.destination); src.start();
}
function sfx(name){
  if(!soundOn || !audioCtx) return;
  if(name==="shoot"){
    var now = performance.now(); if(now - lastShootSfx < 70) return; lastShootSfx = now;
    tone(rand(880,980), .07, "square", .022, 320);
  }
  else if(name==="boom"){ noiseBurst(.22, .13, 700); tone(150,.18,"triangle",.08,55); }
  else if(name==="bigBoom"){ noiseBurst(.7, .24, 420); tone(90,.6,"triangle",.14,34); tone(60,.8,"sine",.16,28,.05); }
  else if(name==="hit"){ noiseBurst(.3,.18,600); tone(220,.25,"sawtooth",.09,70); }
  else if(name==="shieldBreak"){ tone(1200,.25,"sine",.1,2400); tone(1800,.3,"sine",.06,900,.04); }
  else if(name==="crystal"){ tone(rand(1500,1900), .09, "sine", .035, 2400); }
  else if(name==="power"){ [523,659,784,1046].forEach(function(f,i){ tone(f,.14,"triangle",.07,null,i*.055); }); }
  else if(name==="bomb"){ noiseBurst(.8,.22,300); tone(70,.7,"sine",.18,30); tone(1400,.5,"sine",.05,200); }
  else if(name==="alarm"){ [0,.22,.44].forEach(function(d){ tone(392,.16,"sawtooth",.06,392,d); tone(311,.16,"sawtooth",.06,311,d+.11); }); }
  else if(name==="wave"){ tone(440,.12,"triangle",.06); tone(660,.16,"triangle",.06,null,.1); }
  else if(name==="ui"){ tone(700,.07,"triangle",.05,900); }
  else if(name==="over"){ [392,330,262,196].forEach(function(f,i){ tone(f,.34,"triangle",.08,null,i*.19); }); }
  else if(name==="missile"){ tone(300,.18,"sawtooth",.03,900); }
}

/* ---------- حالة اللعبة ---------- */
var G = null;
var bestScore = 0;
function newGame(){
  var d = DIFFS[diffKey];
  return {
    state:"playing", diff:d, diffKey:diffKey, time:0, score:0, wave:0,
    player:{ x:W/2, y:H-110, r:7, lives:d.lives, invuln:1.2, fireT:0, missileT:0, tilt:0, dead:false },
    powers:{ spread:0, missiles:0, magnet:0, shield:false },
    bombs:2, combo:0, comboT:0, maxCombo:0,
    bullets:[], ebullets:[], enemies:[], missilesArr:[], particles:[], pickups:[], crystals:[], floaters:[], rings:[],
    queue:[], waveT:0, betweenT:.25, boss:null, waveDamage:0, shake:0, flash:0, slowmo:0,

    stats:{ kills:0, shots:0, hits:0, crystals:0, bosses:0, perfect:0, damage:0, bombsUsed:0, powersTaken:0 }
  };
}
function multiplier(){ return G ? clamp(1 + Math.floor(G.combo/8), 1, 8) : 1; }
function addScore(base, x, y, label){
  var v = Math.round(base * multiplier() * G.diff.score);
  G.score += v;
  if(x !== undefined) G.floaters.push({ x:x, y:y, t:0, life:.9, txt:(label?label+" ":"")+"+"+fmt(v), color:"#fde68a", size:14 });
  return v;
}

/* World units are uniform in both axes. Reproject the current wave on rotation. */
var keys = {}, pointer = {down:false,id:null,x:0,y:0};
function fitArena(){
  var rect = canvas.getBoundingClientRect();
  if(!rect.width || !rect.height) return;
  var ratio = rect.width/rect.height;
  var oldW = W, oldH = H;
  H = Math.max(428/ratio, rect.height<450 ? 580 : 720);
  W = H*ratio;
  var scale = Math.min(2,window.devicePixelRatio || 1,Math.sqrt(3200000/(rect.width*rect.height)));
  canvas.width = Math.round(rect.width*scale);
  canvas.height = Math.round(rect.height*scale);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  ctx.imageSmoothingQuality = "high";
  if(!G || (oldW===W && oldH===H)) return;
  var sx = W/oldW, sy = H/oldH;
  function remap(o){
    o.x*=sx; o.y*=sy;
    if(o.baseX!==undefined) o.baseX*=sx;
    if(o.targetY!==undefined) o.targetY*=sy;
    if(o.aim!==undefined) o.aim=Math.atan2(sy*Math.sin(o.aim),sx*Math.cos(o.aim));
  }
  remap(G.player); remap(pointer);
  if(G.boss) remap(G.boss);
  [G.bullets,G.ebullets,G.enemies,G.missilesArr,G.pickups,G.crystals,G.particles,G.floaters,G.rings,G.queue].forEach(
    function(list){list.forEach(remap);}
  );
  (G.pendingGroups||[]).forEach(function(group){group.forEach(remap);});
}
new ResizeObserver(function(){fitArena();resizeDust();draw();}).observe($("stage"));

function resetInput(){
  keys={};
  pointer.down=false;
  pointer.id=null;
}
document.addEventListener("keydown",function(e){
  if($("help").open || e.metaKey || e.ctrlKey || e.altKey) return;
  var key = e.key.toLowerCase();
  if(/^Key[A-Z]$/.test(e.code)) key = e.code.slice(3).toLowerCase();
  var playing = G && G.state==="playing";
  if(playing && [" ","arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].includes(key)) e.preventDefault();
  if(e.repeat) return;
  if(playing) keys[key]=true;
  if(key==="p" || key==="escape"){
    if(playing) pauseGame();
    else if(G && G.state==="paused") resumeGame();
  }
  if(playing && (key==="x" || key==="b")) useBomb();
  if(key==="m") toggleSound();
  if(key==="enter" && !e.target.closest("a,button") && (!G || G.state==="over")) startGame();
});
document.addEventListener("keyup",function(e){
  keys[e.key.toLowerCase()]=false;
  if(e.code.startsWith("Key")) keys[e.code.slice(3).toLowerCase()]=false;
});
window.addEventListener("blur",pauseGame);
document.addEventListener("visibilitychange",function(){ if(document.hidden) pauseGame(); });
function point(e){
  var rect=canvas.getBoundingClientRect();
  pointer.x=(e.clientX-rect.left)/rect.width*W;
  pointer.y=(e.clientY-rect.top)/rect.height*H;
  if(e.pointerType!=="mouse") pointer.y-=64;
  pointer.x=clamp(pointer.x,27,W-27); pointer.y=clamp(pointer.y,34,H-39);
}
canvas.addEventListener("pointerdown",function(e){
  if(!G || G.state!=="playing" || pointer.down) return;
  pointer.down=true;pointer.id=e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  point(e);
});
canvas.addEventListener("pointermove",function(e){
  if(pointer.down && e.pointerId===pointer.id) point(e);
});
["lostpointercapture","pointerup","pointercancel"].forEach(function(name){
  canvas.addEventListener(name,function(e){
    if(e.pointerId===pointer.id){ pointer.down=false;pointer.id=null; }
  });
});

/* ---------- توليد الأعداء والموجات ---------- */
function waveHpScale(){ return G.diff.hp * (1 + (G.wave-1) * .07); }
function waveSpeedScale(){ return G.diff.speed * (1 + Math.min(.45, (G.wave-1) * .025)); }
function spawnEnemy(type, x, y, opts){
  opts = opts || {};
  var def = ENEMIES[type];
  var hp = Math.max(1, Math.ceil(def.hp * waveHpScale()));
  var e = {
    formation:opts.formation, type:type, x:x, y:y, baseX:x, r:def.r, hp:hp, maxHp:hp, score:def.score,
    t:0, phase:opts.phase !== undefined ? opts.phase : rand(0,6.28),
    fireT:rand(.9,1.8), flashT:0, dead:false, state:"enter", vx:0, vy:0,
    targetY:opts.targetY || rand(110,200), auxT:rand(1.6,2.6), burst:0
  };
  G.enemies.push(e); return e;
}
function entry(dt,type,x,y,opts){ return { dt:dt, type:type, x:x, y:y, opts:opts||{} }; }

function buildGroups(wave){
  var c = G.diff.count + Math.min(wave,20) * .035;
  function n(base){ return Math.max(2, Math.round(base * c)); }
  var builders = [];
  builders.push(function(){ /* صف لصوص */
    var k=Math.min(n(6) + Math.floor(W / 340), Math.floor(W / 51)), out=[];
    for(var i=0;i<k;i++) out.push(entry(0,"scout", 50 + i*(W-100)/Math.max(1,k-1), -40, {phase:i*.7}));
    return out;
  });
  builders.push(function(){ /* تشكيلة V */
    var k=Math.min(13, n(7) + (W>920 ? 2 : 0)), out=[];
    var spacing=Math.min(122,(W-90)/(k-1)), half=(k-1)*spacing/2;
    var cx=clamp(G.player.x, half+45, W-half-45);
    for(var i=0;i<k;i++){
      var off=i-(k-1)/2;
      out.push(entry(0, i%2 ? "weaver":"scout", cx+off*spacing,-26-Math.abs(off)*39,{phase:i*.5,formation:true}));
    }
    return out;
  });
  builders.push(function(){ /* سيل متعرج */
    var k=n(9), out=[], side=rand(W*.24,W*.76);
    for(var i=0;i<k;i++) out.push(entry(i*.42,"weaver", side + Math.sin(i*1.2)*40, -36, {phase:i*.85}));
    return out;
  });
  builders.push(function(){ /* قوس */
    var k=n(7), out=[];
    for(var i=0;i<k;i++){
      var a=Math.PI*(i/(k-1));
      out.push(entry(0,"scout", W/2+Math.cos(a)*(W*.42), -30-Math.sin(a)*70, {phase:i*.6}));
    }
    return out;
  });
  if(wave>=2){
    builders.push(function(){ /* صف مدفعية بحراسة */
      var k=Math.max(2,Math.round(3*c)), out=[];
      for(var i=0;i<k;i++) out.push(entry(0,"gunner", 80+i*(W-160)/Math.max(1,k-1), -46, {targetY:120+(i%2)*46}));
      for(var j=0;j<n(4);j++) out.push(entry(1.1+j*.3,"scout", rand(50,W-50), -36));
      return out;
    });
    builders.push(function(){ /* انتحاريين من الجناب */
      var k=n(6), out=[];
      for(var i=0;i<k;i++) out.push(entry(i*.55,"kamikaze", i%2?36:W-36, rand(-30,60)+i*8));
      out.push(entry(.4,"gunner", W/2, -46, {targetY:130}));
      return out;
    });
  }
  if(wave>=3){
    builders.push(function(){ /* حصن ومرافقين */
      var out=[entry(0,"tank", rand(130,W-130), -60, {targetY:138})];
      for(var i=0;i<n(5);i++) out.push(entry(.8+i*.45, i%2?"weaver":"scout", rand(45,W-45), -36));
      return out;
    });
    builders.push(function(){ /* حصنين لو الموجة كبيرة */
      if(wave<7) return builders[0]();
      return [entry(0,"tank",110,-60,{targetY:130}), entry(.5,"tank",W-110,-60,{targetY:168}),
              entry(1.4,"kamikaze",W/2,-36), entry(2.2,"kamikaze",70,-36), entry(2.2,"kamikaze",W-70,-36)];
    });
  }
  if(wave>=4){
    builders.push(function(){ /* أشباح */
      var k=Math.max(2,Math.round(2.4*c)), out=[];
      for(var i=0;i<k;i++) out.push(entry(i*.7,"phantom", rand(70,W-70), -42, {targetY:rand(110,210)}));
      for(var j=0;j<n(4);j++) out.push(entry(1+j*.4,"scout", rand(45,W-45), -36));
      return out;
    });
    builders.push(function(){ /* خليط شرس */
      var out=[entry(0,"gunner",90,-46,{targetY:125}), entry(0,"gunner",W-90,-46,{targetY:125}),
               entry(.6,"phantom",W/2,-42,{targetY:170})];
      for(var i=0;i<n(6);i++) out.push(entry(1.2+i*.38, i%3===2?"kamikaze":"weaver", rand(45,W-45), -36));
      return out;
    });
  }
  // Introduce a single specialist with an escort, then mix it into later formations.
  builders.push(function(){
    var out=[entry(0,"gunner",W*.5,-60,{targetY:105})];
    for(var side of [-1,1]){
      out.push(entry(0,"weaver",W*(.5+side*.19),-70,{phase:side*1.5}));
      out.push(entry(.45,"scout",W*(.5+side*.32),-35));
    }
    return out;
  });
  if(wave>=2) builders.push(function(){
    var out=[entry(0,"sniper",W*pick([.27,.73]),-48,{targetY:108})];
    for(var i=0;i<n(4);i++) out.push(entry(.4+i*.35,"scout",W*(i+1)/(n(4)+1),-36));
    return out;
  });
  if(wave>=3) builders.push(function(){
    return [entry(0,"spinner",W*.5,-48,{targetY:155}),
      entry(.25,"weaver",W*.21,-48),entry(.25,"weaver",W*.79,-48),
      entry(1.5,wave>=6?"sniper":"scout",W*.35,-48),entry(1.8,"scout",W*.65,-48)];
  });
  var groupCount = clamp(2 + Math.ceil(wave*.65), 3, 7);
  var groups = [], last = -1;
  for(var g=0; g<groupCount; g++){
    var idx = -1;
    // Let the player see each new ship as its weapon is introduced.
    if(g===0 && wave===1) idx = 1;
    else if(g===1 && wave===1) idx = builders.length-1;
    else if(g===0 && (wave===2 || wave===3)) idx = builders.length-1;
    else {
      do { idx = Math.floor(Math.random()*builders.length); } while(idx===last);
    }
    last = idx; groups.push(builders[idx]());
  }
  return groups;
}

function spawnBoss(){
  var idx = Math.floor(G.wave/5);
  var hp = Math.round((130 + idx*85 + G.wave*5) * G.diff.hp);
  G.boss = {
    isBoss:true, idx:idx, name:BOSS_NAMES[(idx-1)%BOSS_NAMES.length],
    x:W/2, y:-130, r:70, hp:hp, maxHp:hp, t:0, phase:1, entered:false,
    attackT:1.4, orbit:0, bob:0, spiralT:0, spiralA:0, minionT:3.2, burst:0, burstT:0, flashT:0, dead:false
  };
  sfx("alarm");
}

function startWave(){
  G.wave++; G.waveT = 0; G.waveDamage = 0; G.queue = []; G.pendingGroups = []; G.groupWait = 0;
  G.waveActive = true;
  $("sky").style.filter="hue-rotate(" + (Math.floor(G.wave/5)*44 % 360) + "deg)";
  if(G.wave % 5 === 0){ spawnBoss(); return; }
  G.pendingGroups = buildGroups(G.wave);
  sfx("wave");
}
function waveCleared(){
  G.waveActive = false; G.betweenT = 1.45;
  var bonus = 250 + G.wave*50;
  if(G.waveDamage===0){
    G.stats.perfect++;
    bonus += 750 + G.wave*75;
  }
  addScore(bonus,W/2,H*.38, G.waveDamage===0 ? "موجة مثالية" : "مكافأة");
  G.ebullets.forEach(function(b){ if(Math.random()<.35) dropCrystal(b.x,b.y); });
  G.ebullets = [];
}

/* ---------- الغنايم والقوى ---------- */
function dropCrystal(x,y){
  G.crystals.push({ x:x, y:y, vx:rand(-70,70), vy:rand(-60,30), t:0, r:8 });
}
function dropPower(x,y,forceKind){
  var p = G.player, pool = ["spread","spread","missiles","missiles","magnet","shield","bomb"];
  if(!G.powers.shield) pool.push("shield");
  if(p.lives <= 2) pool.push("heal","heal","heal");
  else if(p.lives < 5) pool.push("heal");
  G.pickups.push({ kind:forceKind||pick(pool), x:x, y:y, vy:92, t:0, r:16 });
}
function applyPower(kind){
  var def = POWERS[kind]; G.stats.powersTaken++;
  if(kind==="spread")  G.powers.spread  = Math.min(24, G.powers.spread + def.dur);
  if(kind==="missiles")G.powers.missiles= Math.min(24, G.powers.missiles + def.dur);
  if(kind==="magnet")  G.powers.magnet  = Math.min(26, G.powers.magnet + def.dur);
  if(kind==="shield")  G.powers.shield  = true;
  if(kind==="heal")    G.player.lives   = Math.min(5, G.player.lives + 1);
  if(kind==="bomb")    G.bombs          = Math.min(5, G.bombs + 1);
  if(kind==="heal" || kind==="bomb") G.floaters.push({x:G.player.x,y:G.player.y-52,t:0,life:.85,txt:def.name+" +1",color:def.color,size:16});
  G.rings.push({ x:G.player.x, y:G.player.y, r:8, max:58, t:0, color:def.color });
  sfx("power"); updateToolbar();
}

/* ---------- الانفجارات ---------- */
function explode(x,y,color,count,speed,size){
  for(var i=0;i<count;i++){
    var a = rand(0,6.28), s = rand(speed*.25, speed);
    G.particles.push({ x:x, y:y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, t:0, life:rand(.35,.85),
      color:Math.random()<.3 ? "#fde68a" : color, size:rand(1.6,size||4), drag:2.4 });
  }
}
function sparks(x,y,color){
  for(var i=0;i<4;i++) G.particles.push({ x:x, y:y, vx:rand(-140,140), vy:rand(-40,170), t:0,
    life:rand(.12,.28), color:color||"#fde68a", size:rand(1.2,2.6), drag:1 });
}

/* ---------- إطلاق النار ---------- */
function enemyBullet(x,y,angle,speed,color,r){
  G.ebullets.push({ x:x, y:y, vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed,
    r:r||5.5, color:color||"#f472b6", t:0 });
}
function aimedAngle(x,y){ return Math.atan2(G.player.y-y, G.player.x-x); }
function playerShoot(){
  var p = G.player;
  if(G.powers.spread > 0){
    [-.30,-.15,0,.15,.30].forEach(function(a){
      G.bullets.push({ x:p.x+Math.sin(a)*16, y:p.y-18, vx:Math.sin(a)*660, vy:-Math.cos(a)*660, r:5, dmg:1 });
      G.stats.shots++;
    });
  } else {
    [-10,10].forEach(function(off){
      G.bullets.push({ x:p.x+off, y:p.y-16, vx:off*1.4, vy:-680, r:5, dmg:1 });
      G.stats.shots++;
    });
  }
  sfx("shoot");
}
function useBomb(){
  if(!G || G.state!=="playing" || G.bombs<=0 || G.player.dead) return;
  G.bombs--; G.stats.bombsUsed++;
  G.ebullets.forEach(function(b){ if(Math.random()<.3) dropCrystal(b.x,b.y); });
  G.ebullets = [];
  G.enemies.slice().forEach(function(e){ hurtEnemy(e, 9, true); });
  if(G.boss && G.boss.entered) hurtBoss(26);
  G.rings.push({ x:G.player.x, y:G.player.y, r:10, max:Math.hypot(W,H), t:0, color:"#a78bfa", thick:true });
  G.shake = Math.max(G.shake, 9); G.flash = .36; G.flashColor = "143,99,255"; G.player.invuln = Math.max(G.player.invuln, 1.1);
  sfx("bomb"); updateToolbar();
}

/* ---------- الضرر والقتل ---------- */
function hurtEnemy(e, dmg, byBomb){
  if(e.dead) return;
  e.hp -= dmg; e.flashT = .09;
  if(e.hp <= 0) killEnemy(e, byBomb);
}
function killEnemy(e, byBomb){
  if(e.dead) return; e.dead = true;
  var def = ENEMIES[e.type];
  G.stats.kills++; G.combo++; G.comboT = 3.2;
  G.maxCombo = Math.max(G.maxCombo, G.combo);
  addScore(def.score, e.x, e.y);
  explode(e.x, e.y, def.color, e.type==="tank"?44:20, e.type==="tank"?300:240, e.type==="tank"?5.5:4);
  G.rings.push({ x:e.x, y:e.y, r:5, max:e.type==="tank"?86:46, t:0, color:def.color });
  G.shake = Math.max(G.shake, e.type==="tank"?8:2.5);
  sfx(e.type==="tank" ? "bigBoom" : "boom");
  var crys = e.type==="tank" ? 7 : (Math.random()<.62 ? irand(1,3) : 0);
  for(var i=0;i<crys;i++) dropCrystal(e.x+rand(-16,16), e.y+rand(-12,12));
  var chance = def.drop;
  if(Math.random() < chance) dropPower(e.x, e.y);
  if(G.diff.revenge && !byBomb && e.y > 0 && e.y < H-80 && !G.player.dead)
    enemyBullet(e.x, e.y, aimedAngle(e.x,e.y), 185, "#facc15", 5);
}
function hurtBoss(dmg){
  var b = G.boss; if(!b || b.dead) return;
  b.hp -= dmg; b.flashT = .08;
  if(b.hp <= 0){
    b.dead = true; G.stats.bosses++; G.stats.kills++;
    G.combo += 6; G.comboT = 3.2; G.maxCombo = Math.max(G.maxCombo, G.combo);
    addScore(5000, b.x, b.y, "سقط " + b.name);
    explode(b.x, b.y, "#f472b6", 130, 420, 6.5);
    explode(b.x, b.y, "#38bdf8", 60, 300, 5);
    G.rings.push({x:b.x,y:b.y,r:10,max:300,t:0,color:"#f9a8d4",thick:true});
    G.rings.push({x:b.x,y:b.y,r:10,max:190,t:-.12,color:"#fde68a",thick:true});
    G.shake = 16; G.flash = .5; G.flashColor = "255,185,96"; G.slowmo = .55;
    for(var i=0;i<22;i++) dropCrystal(b.x+rand(-70,70), b.y+rand(-40,40));
    dropPower(b.x-46, b.y); dropPower(b.x+46, b.y, G.player.lives<=2 ? "heal" : null);
    G.bombs = Math.min(5, G.bombs+1);
    G.enemies.slice().forEach(function(e){ e.dead = true; explode(e.x,e.y,ENEMIES[e.type].color,16,220,4); });
    G.ebullets = [];
    sfx("bigBoom"); G.boss = null; updateToolbar();
  }
}
function damagePlayer(){
  var p = G.player;
  if(p.invuln > 0 || p.dead) return;
  if(G.powers.shield){
    G.powers.shield = false; p.invuln = 1.4;
    G.rings.push({x:p.x,y:p.y,r:14,max:80,t:0,color:"#34d399",thick:true});
    G.floaters.push({x:p.x,y:p.y-44,t:0,life:1.1,txt:"− درع",color:"#6ee7b7",size:17});
    G.ebullets = G.ebullets.filter(function(b){ return dist2(b.x,b.y,p.x,p.y) > 130*130; });
    sfx("shieldBreak"); return;
  }
  p.lives--; G.stats.damage++; G.waveDamage++;
  G.combo = 0; G.comboT = 0; p.invuln = 2;
  G.shake = 11; G.flash = .48; G.flashColor = "244,63,94";
  explode(p.x, p.y, "#38bdf8", 34, 300, 5);
  G.ebullets = G.ebullets.filter(function(b){ return dist2(b.x,b.y,p.x,p.y) > 150*150; });
  sfx("hit");
  if(p.lives <= 0){
    p.dead = true; G.overT = 1.6; G.slowmo = .8; G.shake = 22;
    explode(p.x, p.y, "#38bdf8", 120, 430, 6.5);
    explode(p.x, p.y, "#fbbf24", 60, 300, 5);
    G.rings.push({x:p.x,y:p.y,r:10,max:280,t:0,color:"#38bdf8",thick:true});
    sfx("bigBoom");
  }
}
/* ---------- تحديث الأعداء ---------- */
function updateEnemy(e, dt){
  if(e.dead) return;
  var s = waveSpeedScale(), d = G.diff, p = G.player;
  e.t += dt; e.flashT = Math.max(0, e.flashT - dt);
  var canFire = e.y > 16 && e.y < H-140 && !p.dead;

  // Ease out of the V as the squadron approaches the player.
  var release = e.formation ? clamp((e.t-2.8)/1.3,0,1) : 1;
  if(e.type==="scout"){
    e.y += 108*s*dt;
    e.x = clamp(e.baseX + Math.sin(e.t*2.1+e.phase)*20*release, 20, W-20);
    e.fireT -= dt;
    if(canFire && G.wave>=2 && e.fireT<=0){
      e.fireT = rand(2.2,3.4)*d.fireGap;
      if(Math.random()<.6) enemyBullet(e.x, e.y+14, Math.PI/2 + rand(-.12,.12), 205*d.bullet, "#fb7185");
    }
  }
  else if(e.type==="weaver"){
    e.y += (108-24*release)*s*dt;
    e.x = clamp(e.baseX + Math.sin(e.t*2.7+e.phase)*release*Math.min(85, e.baseX-24, W-e.baseX-24), 24, W-24);
    e.fireT -= dt;
    if(canFire && G.wave>=4 && e.fireT<=0){
      e.fireT = rand(2.6,3.8)*d.fireGap;
      enemyBullet(e.x, e.y+12, aimedAngle(e.x,e.y), 195*d.bullet, "#c084fc");
    }
  }
  else if(e.type==="gunner"){
    if(e.t > 11){ e.y += 135*s*dt; }
    else if(e.y < e.targetY){ e.y += 145*s*dt; }
    else {
      e.x = clamp(e.baseX + Math.sin(e.t*.9+e.phase)*58, 30, W-30);
      e.fireT -= dt;
      if(canFire && e.fireT<=0){
        e.fireT = 1.85*d.fireGap;
        var a = aimedAngle(e.x,e.y);
        enemyBullet(e.x-13, e.y+16, a-.05, 238*d.bullet, "#fb923c");
        enemyBullet(e.x+13, e.y+16, a+.05, 238*d.bullet, "#fb923c");
      }
    }
  }
  else if(e.type==="kamikaze"){
    if(e.state==="enter"){
      e.y += 128*s*dt;
      e.x += clamp(p.x-e.x, -60, 60)*dt*1.4;
      if(e.t > 1.15 || e.y > 210){ e.state="warn"; e.auxT = .60; e.aim = aimedAngle(e.x,e.y); }
    } else if(e.state==="warn"){
      e.auxT -= dt;
      if(e.auxT<=0){
        e.state="dive";
        var ang = e.aim, sp = 445*s;
        e.vx = Math.cos(ang)*sp; e.vy = Math.sin(ang)*sp;
        tone(980,.16,"sawtooth",.035,1800);
      }
    } else {
      e.x += e.vx*dt; e.y += e.vy*dt;
      if(Math.random()<.75) G.particles.push({x:e.x+rand(-5,5),y:e.y+rand(-5,5),vx:-e.vx*.12,vy:-e.vy*.12,
        t:0,life:.32,color:"#facc15",size:rand(2,4),drag:0});
    }
  }
  else if(e.type==="sniper"){
    if(e.t>13 && e.state!=="lock"){ e.y+=165*s*dt; return; }
    if(e.y<e.targetY){ e.y+=155*s*dt; return; }
    if(e.state==="lock"){
      e.auxT-=dt;
      if(e.auxT<=0){
        // The burst follows the announced line, even if the player has moved.
        for(var shot=0;shot<3;shot++){
          enemyBullet(e.x,e.y,e.aim,(375+shot*73)*d.bullet,"#ff4d9f",6.5);
        }
        tone(1240,.22,"sawtooth",.026,240);
        e.state="strafe"; e.fireT=1.9*d.fireGap;
        e.baseX=rand(.16,.84)*W;
      }
    }else{
      e.x+=(e.baseX-e.x)*Math.min(1,dt*1.8);
      e.fireT-=dt;
      if(canFire && e.fireT<=0){
        e.aim=aimedAngle(e.x,e.y); e.auxT=.9; e.state="lock";
        tone(650,.11,"sine",.045,1070);
      }
    }
  }
  else if(e.type==="spinner"){
    if(e.t>12){ e.y+=165*s*dt; return; }
    if(e.y<e.targetY){ e.y+=135*s*dt; return; }
    e.x=clamp(e.baseX+Math.sin((e.t-1.5)*1.1)*Math.min(160,W*.21),35,W-35);
    e.fireT-=dt;
    if(canFire && e.fireT<=0){
      e.fireT=2.4*d.fireGap+.3;
      e.phase+=Math.PI/10;
      for(var j=0;j<10;j++) enemyBullet(e.x,e.y,e.phase+j*Math.PI/5,154*d.bullet,"#c9fa40",5);
      G.rings.push({x:e.x,y:e.y,r:5,max:64,t:0,color:"#a2fd42"});
      tone(340,.18,"sine",.06,690);
    }
  }
  else if(e.type==="phantom"){
    if(e.t>14){ e.y+=155*s*dt; return; }
    if(e.y < e.targetY) e.y += 150*s*dt;
    else {
      e.x = clamp(e.baseX + Math.sin(e.t*1.6+e.phase)*34, 30, W-30);
      e.auxT -= dt;
      if(e.auxT<=0){
        explode(e.x,e.y,"#2dd4bf",14,170,3.5);
        e.baseX = rand(60,W-60); e.x = e.baseX; e.y = rand(92,240); e.targetY = e.y;
        e.auxT = rand(2.2,3.2); explode(e.x,e.y,"#2dd4bf",14,170,3.5);
        tone(1400,.14,"sine",.03,500);
      }
      e.fireT -= dt;
      if(canFire && e.fireT<=0 && e.burst<=0){ e.burst = 3; e.burstT = 0; e.fireT = 2.5*d.fireGap; }
      if(e.burst>0){
        e.burstT -= dt;
        if(e.burstT<=0){ e.burst--; e.burstT = .14;
          if(canFire) enemyBullet(e.x, e.y+14, aimedAngle(e.x,e.y), 252*d.bullet, "#2dd4bf"); }
      }
    }

  }
  else if(e.type==="tank"){
    if(e.y < e.targetY) e.y += 52*s*dt;
    else {
      e.x = clamp(e.baseX + Math.sin(e.t*.45+e.phase)*46, 46, W-46);
      e.fireT -= dt;
      if(canFire && e.fireT<=0){
        e.fireT = 2.15*d.fireGap;
        for(var i=-2;i<=2;i++)
          enemyBullet(e.x+i*11, e.y+26, Math.PI/2 + i*.24, 198*d.bullet, "#f87171", 6);
      }
    }
  }
}

/* ---------- تحديث البوس ---------- */
function updateBoss(b, dt){
  var d = G.diff, p = G.player;
  b.t += dt; b.flashT = Math.max(0, b.flashT-dt);
  if(!b.entered){
    b.y += 78*dt;
    if(b.y >= 144){ b.y = 144; b.entered = true; b.t = 0; }
    return;
  }
  var frac = b.hp / b.maxHp;
  var phase = frac > .66 ? 1 : (frac > .33 ? 2 : 3);
  if(phase !== b.phase){
    b.phase = phase; b.attackT = .7; b.minionT = 1.2;
    G.ebullets.forEach(function(x){ if(Math.random()<.4) dropCrystal(x.x,x.y); });
    G.ebullets = []; G.shake = 12;
    G.rings.push({x:b.x,y:b.y,r:12,max:210,t:0,color:phase===2?"#fbbf24":"#f472b6",thick:true});
    sfx("alarm");
  }
  b.orbit += dt*(phase===3 ? 1.05 : .55);
  b.bob += dt*(phase===3 ? 1.7 : .8);
  var amplitude = Math.min(W*.30, W/2-110);
  b.x = W/2 + Math.sin(b.orbit)*amplitude;
  b.y = 144 + Math.sin(b.bob)*(phase===3?32:16);
  if(p.dead) return;

  b.attackT -= dt;
  if(phase===1 && b.attackT<=0){
    b.attackT = 1.55*d.fireGap + .25;
    b.burst = (b.burst+1) % 2;
    if(b.burst===0 && b.idx%4===2){
      for(var side of [-1,1]){
        var sx=b.x+side*66;
        for(var j=-2;j<=2;j++) enemyBullet(sx,b.y+41,aimedAngle(sx,b.y+41)+j*.19,186*d.bullet,"#f472b6",5);
      }
    } else if(b.burst===0 && b.idx%4===3){
      for(var j=-2;j<=2;j++){
        var sx=b.x+j*37;
        enemyBullet(sx,b.y+36,Math.PI/2, (230+Math.abs(j)*54)*d.bullet, "#ff8132",7);
      }
    } else if(b.burst===0 && b.idx%4===0){
      for(var j=0;j<16;j++) enemyBullet(b.x,b.y+24,j*Math.PI/8,188*d.bullet,"#37f7c4",6);
    } else if(b.burst===0){
      for(var i=-4;i<=4;i++) enemyBullet(b.x, b.y+44, Math.PI/2 + i*.19, 202*d.bullet, "#f472b6", 6);
    } else {
      var a = aimedAngle(b.x,b.y);
      [-.14,0,.14].forEach(function(off){ enemyBullet(b.x, b.y+40, a+off, 262*d.bullet, "#fb923c", 6); });
    }
    tone(180,.14,"sawtooth",.04,90);
  }
  else if(phase===2){
    if(b.attackT<=0){
      b.attackT = 1.25*d.fireGap + .2;
      var a2 = aimedAngle(b.x,b.y);
      [-.2,-.07,.07,.2].forEach(function(off){ enemyBullet(b.x, b.y+42, a2+off, 245*d.bullet, "#fbbf24", 6); });
      for(var j=-3;j<=3;j+=3) enemyBullet(b.x+j*16, b.y+30, Math.PI/2 + j*.13, 188*d.bullet, "#f472b6", 5.5);
    }
    b.minionT -= dt;
    if(b.minionT<=0){
      b.minionT = 6.5;
      if(G.enemies.length < 6){
        var types = G.wave>=10 ? ["kamikaze","weaver","gunner","sniper","spinner"] : ["scout","weaver","kamikaze"];
        for(var k=0;k<3;k++) spawnEnemy(pick(types), clamp(b.x+(k-1)*110,40,W-40), -36);
      }
    }
  }
  else if(phase===3){
    b.spiralT -= dt;
    if(b.spiralT<=0){
      b.spiralT = .115 * Math.sqrt(d.fireGap) + .018;
      b.spiralA += b.idx % 2 ? .42 : -.42;
      [0, Math.PI].forEach(function(off){
        var ang = b.spiralA + off;
        if(Math.sin(ang) > -.55) enemyBullet(b.x, b.y+26, ang, 172*d.bullet, "#f472b6", 5.5);
      });
    }
    if(b.attackT<=0){
      b.attackT = 2.1*d.fireGap + .5;
      var a3 = aimedAngle(b.x,b.y);
      [-.1,0,.1].forEach(function(off){ enemyBullet(b.x, b.y+42, a3+off, 288*d.bullet, "#facc15", 6); });
      tone(150,.18,"sawtooth",.05,70);
    }
  }
}

/* ---------- تحديث اللاعب ---------- */
function updatePlayer(dt){
  var p = G.player;
  p.invuln = Math.max(0, p.invuln-dt);
  if(p.dead) return;
  var focus = keys["shift"] || keys["Shift"];
  var dx = 0, dy = 0;
  if(keys["arrowleft"]||keys["a"]) dx -= 1;
  if(keys["arrowright"]||keys["d"]) dx += 1;
  if(keys["arrowup"]||keys["w"]) dy -= 1;
  if(keys["arrowdown"]||keys["s"]) dy += 1;
  var vx = 0;
  if(dx || dy){
    var len = Math.hypot(dx,dy), sp = focus ? 158 : 352;
    vx = dx/len*sp*(focus ? 1 : clamp(W/540,1,2.25));
    p.x += vx*dt; p.y += dy/len*sp*dt;
  } else if(pointer.down){
    var tx = pointer.x, ty = pointer.y;
    var ddx = tx-p.x, ddy = ty-p.y, dist = Math.hypot(ddx,ddy);
    if(dist > 2){
      var step = Math.min(dist, Math.max(1050,W*1.45)*dt);
      vx = ddx/dist*Math.min(1050, dist*9);
      p.x += ddx/dist*step; p.y += ddy/dist*step;
    }
  }
  p.x = clamp(p.x, 27, W-27); p.y = clamp(p.y, 34, H-39);
  p.tilt += ((clamp(vx/420,-1,1)*.34) - p.tilt) * Math.min(1, dt*10);
  p.focus = !!focus;

  var firing = keys[" "] || keys["z"] || keys["j"] || pointer.down;
  p.fireT -= dt;
  if(firing && p.fireT<=0){ p.fireT = .15; playerShoot(); }
  if(!firing) p.fireT = Math.min(p.fireT, .03);

  if(G.powers.missiles > 0){
    p.missileT -= dt;
    if(p.missileT<=0 && (G.enemies.length || G.boss)){
      p.missileT = .68;
      [-1,1].forEach(function(side){
        G.missilesArr.push({ x:p.x+side*20, y:p.y+6, vx:side*190, vy:-160, t:0, r:7 });
      });
      sfx("missile");
    }
  }
}

/* ---------- التحديث العام ---------- */
function update(dt){
  if(!G || G.state!=="playing") return;

  if(G.slowmo > 0){ G.slowmo -= dt; dt *= .38; }
  G.time += dt; G.waveT += dt;
  G.shake = Math.max(0, G.shake - dt*46);
  G.flash = Math.max(0, G.flash - dt*1.7);

  /* عدّادات */
  ["spread","missiles","magnet"].forEach(function(k){ G.powers[k] = Math.max(0, G.powers[k]-dt); });
  if(G.combo > 0){ G.comboT -= dt; if(G.comboT<=0) G.combo = 0; }

  /* الموجات */
  if(!G.waveActive && !G.player.dead){
    G.betweenT -= dt;
    if(G.betweenT<=0) startWave();
  }
  if(G.waveActive && !G.player.dead){
    G.groupWait -= dt;
    if(!G.queue.length && G.pendingGroups && G.pendingGroups.length &&
       (G.enemies.length <= 2 || G.groupWait <= 0)){
      var grp = G.pendingGroups.shift();
      grp.forEach(function(en){ en.at = G.waveT + en.dt; G.queue.push(en); });
      G.groupWait = G.wave===1 ? 3.8 : 6;
    }
    G.queue = G.queue.filter(function(en){
      if(G.waveT >= en.at){ spawnEnemy(en.type, en.x, en.y, en.opts); return false; }
      return true;
    });
    if(!G.queue.length && !(G.pendingGroups||[]).length && !G.enemies.length && !G.boss && !G.player.dead)
      waveCleared();
  }

  updatePlayer(dt);
  G.enemies.forEach(function(e){ updateEnemy(e, dt); });
  if(G.boss) updateBoss(G.boss, dt);
  G.enemies = G.enemies.filter(function(e){
    return !e.dead && e.y < H+80 && (e.state!=="dive" || e.y > -70) && e.x > -110 && e.x < W+110;
  });

  var p = G.player;

  /* طلقات اللاعب */
  G.bullets = G.bullets.filter(function(b){
    b.x += b.vx*dt; b.y += b.vy*dt;
    if(b.y < -24 || b.x < -24 || b.x > W+24) return false;
    if(G.boss && G.boss.entered && dist2(b.x,b.y,G.boss.x,G.boss.y) < Math.pow(G.boss.r+b.r,2)){
      G.stats.hits++; sparks(b.x, b.y+8, "#f9a8d4"); hurtBoss(b.dmg); return false;
    }
    for(var i=0;i<G.enemies.length;i++){
      var e = G.enemies[i];
      if(!e.dead && e.y > -8 && dist2(b.x,b.y,e.x,e.y) < Math.pow(e.r+b.r,2)){
        G.stats.hits++; sparks(b.x, b.y+6); hurtEnemy(e, b.dmg); return false;
      }
    }
    return true;
  });
  G.enemies = G.enemies.filter(function(e){ return !e.dead; });

  /* الصواريخ الموجّهة */
  G.missilesArr = G.missilesArr.filter(function(m){
    m.t += dt;
    var targets = G.enemies.filter(function(e){ return e.y > -20; });
    if(G.boss && G.boss.entered) targets.push(G.boss);
    var best = null, bd = 1e12;
    targets.forEach(function(e){ var dd = dist2(m.x,m.y,e.x,e.y); if(dd<bd){ bd=dd; best=e; } });
    if(best){
      var want = Math.atan2(best.y-m.y, best.x-m.x);
      var cur = Math.atan2(m.vy, m.vx);
      var diff = want - cur;
      while(diff > Math.PI) diff -= Math.PI*2;
      while(diff < -Math.PI) diff += Math.PI*2;
      cur += clamp(diff, -6.2*dt, 6.2*dt);
      var sp = Math.min(560, Math.hypot(m.vx,m.vy) + 900*dt);
      m.vx = Math.cos(cur)*sp; m.vy = Math.sin(cur)*sp;
    } else { m.vy -= 700*dt; }
    m.x += m.vx*dt; m.y += m.vy*dt;
    G.particles.push({x:m.x,y:m.y+6,vx:rand(-30,30),vy:rand(40,110),t:0,life:.3,color:"#f9a8d4",size:rand(1.8,3.4),drag:0});
    if(m.y < -30 || m.x < -40 || m.x > W+40 || m.t > 4) return false;
    var hit = null;
    if(G.boss && G.boss.entered && dist2(m.x,m.y,G.boss.x,G.boss.y) < Math.pow(G.boss.r+8,2)) hit = G.boss;
    if(!hit) for(var i=0;i<G.enemies.length;i++){
      var e2 = G.enemies[i];
      if(e2.y > -20 && dist2(m.x,m.y,e2.x,e2.y) < Math.pow(e2.r+8,2)){ hit = e2; break; }
    }
    if(hit){
      explode(m.x, m.y, "#f472b6", 22, 280, 4.5);
      G.rings.push({x:m.x,y:m.y,r:6,max:62,t:0,color:"#f472b6"});
      G.enemies.slice().forEach(function(e3){
        if(dist2(m.x,m.y,e3.x,e3.y) < 68*68) hurtEnemy(e3, 3);
      });
      if(G.boss && dist2(m.x,m.y,G.boss.x,G.boss.y) < 120*120) hurtBoss(4);
      G.enemies = G.enemies.filter(function(e4){ return !e4.dead; });
      sfx("boom"); return false;
    }
    return true;
  });

  /* طلقات الأعداء */
  var hitPlayer = false;
  G.ebullets = G.ebullets.filter(function(b){
    b.t += dt; b.x += b.vx*dt; b.y += b.vy*dt;
    if(b.y > H+26 || b.y < -40 || b.x < -30 || b.x > W+30) return false;
    if(!p.dead && p.invuln<=0 && dist2(b.x,b.y,p.x,p.y) < Math.pow(p.r+b.r,2)){
      hitPlayer = true; return false;
    }
    return true;
  });

  if(hitPlayer) damagePlayer();

  /* تصادم مباشر */
  if(!p.dead && p.invuln<=0){
    G.enemies.slice().forEach(function(e){
      if(!e.dead && dist2(e.x,e.y,p.x,p.y) < Math.pow(e.r*.82+10,2)){
        e.dead = true; explode(e.x,e.y,ENEMIES[e.type].color,26,280,4.5);
        damagePlayer();
      }
    });
    G.enemies = G.enemies.filter(function(e){ return !e.dead; });
    if(G.boss && G.boss.entered && dist2(G.boss.x,G.boss.y,p.x,p.y) < Math.pow(G.boss.r*.85+10,2))
      damagePlayer();
  }

  /* البلّورات */
  G.crystals = G.crystals.filter(function(c){
    c.t += dt;
    var d2 = dist2(c.x,c.y,p.x,p.y);
    if(!p.dead && (G.powers.magnet>0 || d2 < 86*86)){
      var a = Math.atan2(p.y-c.y, p.x-c.x), pull = G.powers.magnet>0 ? 1500 : 900;
      c.vx += Math.cos(a)*pull*dt; c.vy += Math.sin(a)*pull*dt;
    } else { c.vy += 300*dt; c.vx *= (1-dt*1.6); c.vy = Math.min(c.vy, 190); }
    c.x += c.vx*dt; c.y += c.vy*dt;
    if(!p.dead && d2 < 30*30){
      G.stats.crystals++; addScore(30);
      sparks(p.x, p.y-8, "#67e8f9"); sfx("crystal"); return false;
    }
    return c.y < H+30;
  });

  /* الكبسولات */
  G.pickups = G.pickups.filter(function(c){
    c.t += dt;
    if(!p.dead && G.powers.magnet>0){
      var a = Math.atan2(p.y-c.y, p.x-c.x);
      c.x += Math.cos(a)*340*dt; c.y += Math.sin(a)*340*dt;
    } else {
      c.y += c.vy*dt; c.x += Math.sin(c.t*3)*26*dt;
    }
    if(!p.dead && dist2(c.x,c.y,p.x,p.y) < 38*38){ applyPower(c.kind); return false; }
    return c.y < H+36;
  });

  if(p.dead && G.overT !== undefined){
    G.overT -= dt;
    if(G.overT<=0){ G.overT = undefined; showGameOver(); }
  }
  updateFx(dt);
}
function updateFx(dt){
  if(!G) return;
  G.particles = G.particles.filter(function(q){
    q.t += dt;
    if(q.drag){ q.vx *= (1-dt*q.drag*.6); q.vy *= (1-dt*q.drag*.6); }
    q.x += q.vx*dt; q.y += q.vy*dt;
    return q.t < q.life;
  });
  G.floaters = G.floaters.filter(function(f){ f.t += dt; f.y -= 42*dt; return f.t < f.life; });
  G.rings = G.rings.filter(function(r){
    r.t += dt*2.4;
    if(r.t < 0) return true;
    r.r = 8 + (r.max-8) * (1-Math.pow(1-Math.min(1,r.t),3));
    return r.t < 1;
  });
}

/* Minimal HUD. Keep the battle clear when there are no active powers. */
var lastHud = 0;
function updateHUD(force){
  if(!G || G.state!=="playing" || (!force && performance.now()-lastHud<85)) return;
  lastHud=performance.now();
  var lives=G.player.lives;
  $("hud-lives").innerHTML="♥".repeat(lives)+'<span class="off">'+"♥".repeat(5-lives)+"</span>";
  $("hud-lives").setAttribute("aria-label","الطاقة "+lives);
  $("hud-score").textContent=fmt(G.score);
  $("hud-wave").textContent=Math.max(1,G.wave);
  $("multi").hidden=G.combo===0;
  $("hud-combo").textContent="×"+multiplier();
  $("combo-fill").style.width=clamp(G.comboT/3.2,0,1)*100+"%";
  var active="";
  for(var key of ["shield","missiles","magnet","spread"]){
    var time=G.powers[key];
    if(!time) continue;
    active+='<span class="power" style="color:'+POWERS[key].color+'" title="'+POWERS[key].name+'">'+
      powerIcon(key)+(key==="shield"?"":Math.ceil(time))+'</span>';
  }
  if(active!==lastEffects){ $("effects").innerHTML=active; lastEffects=active; }
  updateToolbar();
}
var lastEffects="";
function updateToolbar(){
  var playing=G && G.state==="playing" && !G.player.dead;
  $("btn-pause").hidden=!playing;
  $("btn-bomb").hidden=!playing;
  $("btn-bomb").disabled=!playing || !G.bombs;
  $("bomb-label").textContent=G ? G.bombs : 0;
}
function showOverlay(id){
  for(var name of ["ov-menu","ov-pause","ov-over"]) $(name).hidden=name!==id;
  $("stage").classList.toggle("menu",!G);
  $("stage").classList.toggle("playing",!id);
  $("launch").hidden=!!G;
  $("home").hidden=!!G;
  $("sky").hidden=!G;
  canvas.hidden=!G;
  $("hud").hidden=!G || G.state!=="playing";
  $("effects").hidden=!G || G.state!=="playing";
  updateToolbar();
  if(!G) $("best").hidden=!bestScore;
}
function startGame(){
  ensureAudio();resetInput();
  G=null;canvas.hidden=false;fitArena();
  G=newGame();
  $("sky").style.filter="none";
  showOverlay(null);updateHUD(true);
  canvas.focus({preventScroll:true});
  sfx("wave");
}
function pauseGame(){
  if(!G || G.state!=="playing" || G.player.dead) return;
  G.state="paused";resetInput();
  showOverlay("ov-pause");$("btn-resume").focus({preventScroll:true});
}
function resumeGame(){
  if(!G || G.state!=="paused") return;
  resetInput();G.state="playing";showOverlay(null);
  canvas.focus({preventScroll:true});ensureAudio();
}
function goMenu(){
  G=null;resetInput();showOverlay("ov-menu");
  $("btn-start").focus({preventScroll:true});
}
function showGameOver(){
  G.state="over";resetInput();
  var record=G.score>bestScore;
  bestScore=Math.max(bestScore,G.score);
  $("best-score").textContent=fmt(bestScore);
  $("over-title").textContent=record?"رقم قياسي جديد!":"انتهت المعركة";
  $("final-stats").innerHTML=[["النقاط",fmt(G.score)],["الموجة",G.wave],["السفن",G.stats.kills],["الوقت",fmtTime(G.time)]]
    .map(function(item){return "<div>"+item[0]+'<bdi class="number" dir="ltr">'+item[1]+"</bdi></div>";}).join("");
  showOverlay("ov-over");$("btn-again").focus({preventScroll:true});sfx("over");
}
function toggleSound(){
  soundOn=!soundOn;
  $("btn-sound").setAttribute("aria-pressed", String(soundOn));
  if(soundOn){ensureAudio();sfx("ui");}
}
$("btn-help").onclick=function(){pauseGame();$("help").showModal();};
$("btn-sound").onclick=toggleSound;
$("btn-start").onclick=startGame;
$("btn-again").onclick=startGame;
$("btn-resume").onclick=resumeGame;
$("btn-pause").onclick=pauseGame;
$("btn-quit").onclick=goMenu;
$("btn-menu").onclick=goMenu;
$("btn-bomb").onclick=useBomb;
if(document.fullscreenEnabled){
  var full=$("btn-full");
  full.hidden=false;
  full.onclick=async function(){
    try{
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    }catch(error){ full.hidden=true; }
  };
  document.addEventListener("fullscreenchange",function(){
    full.setAttribute("aria-pressed",String(!!document.fullscreenElement));
    full.title=document.fullscreenElement?"الخروج من ملء الشاشة":"ملء الشاشة";
    full.setAttribute("aria-label",full.title);
  });
}
document.addEventListener("pointerdown",ensureAudio,{once:true});

var lastT=performance.now(), dustT=0;
function loop(t){
  var dt=clamp((t-lastT)/1000,0,.066);
  lastT=t;
  if(G && G.state==="playing"){
    // Substep fast projectiles on slower phones.
    var steps=Math.ceil(dt*60);
    for(var i=0;i<steps;i++) update(dt/steps);
    draw();
    updateHUD(false);
  }
  if(!reduced && t-dustT>=32 && (!G || G.state==="playing")){
    drawDust(t/1000); dustT=t;
  }
  requestAnimationFrame(loop);
}
resizeDust();
requestAnimationFrame(loop);
