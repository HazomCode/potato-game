"use strict";
/* Galaxy and sprite atlases. The dust is composited separately at 30 fps. */
var reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
var dust=document.getElementById("dust"), skyCtx=dust.getContext("2d");
var stars=Array.from({length:270},function(){
  return {x:Math.random(),y:Math.random(),z:.18+Math.random()**3,tw:Math.random()*6.28};
});
function resizeDust(){
  dust.width=dust.clientWidth;
  dust.height=dust.clientHeight;
  drawDust(0);
}
function drawDust(now){
  var w=dust.width,h=dust.height;
  skyCtx.clearRect(0,0,w,h);
  var count=Math.min(stars.length,Math.ceil(w*h/3800));
  for(var i=0;i<count;i++){
    var s=stars[i],x=s.x*w,y=(s.y*h+now*s.z*(G?50:7))%h;
    var size=s.z*1.45;
    skyCtx.globalAlpha=(.57+.31*Math.sin(now*1.9+s.tw))*(G?1:.66);
    skyCtx.fillStyle=i%7===0?"#ffe5a9":"#b9e5ff";
    skyCtx.fillRect(x,y,size,size*(G?1+s.z:1));
    if(i%22===0){
      skyCtx.fillRect(x-2.5,y,6,.75);
      skyCtx.fillRect(x,y-2.5,.75,6);
    }
  }
}
var fleet=new Image(), commanders=new Image();
fleet.src="space/fleet.webp";
commanders.src="space/commanders.webp";
// Art bounds in the original 1254px atlas. Draw each cell without sampling adjacent ships.
var frames=[
  [15,0,390,397],[439,0,376,397],[848,14,397,385],
  [28,413,363,366],[440,406,375,376],[839,407,414,376],
  [0,783,419,420],[423,785,410,420],[835,785,419,420]
];
var bossFrames=[[0,40,627,525],[630,0,624,606],[0,646,627,604],[628,640,626,608]];
function sprite(img,frame,width,flash,color){
  if(!img.naturalWidth){
    poly([[0,width*.45],[-width*.48,-width*.32],[0,-width*.16],[width*.48,-width*.32]],color,"#fff");
    return;
  }
  var f=img.naturalWidth/1254, height=width*frame[3]/frame[2];
  function paint(){
    ctx.drawImage(img,frame[0]*f,frame[1]*f,frame[2]*f,frame[3]*f,-width/2,-height/2,width,height);
  }
  paint();
  if(flash>0){
    ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha=flash*7;paint();ctx.restore();
  }
}
var halos=new Map();
function glow(x,y,r,color,strength){
  var halo=halos.get(color);
  if(!halo){
    halo=document.createElement("canvas");
    halo.width=halo.height=96;
    var h=halo.getContext("2d"),g=h.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,color);g.addColorStop(.36,color+"77");g.addColorStop(1,color+"00");
    h.fillStyle=g;h.fillRect(0,0,96,96);halos.set(color,halo);
  }
  ctx.save();ctx.globalCompositeOperation="lighter";ctx.globalAlpha*=strength;
  ctx.drawImage(halo,x-r,y-r,r*2,r*2);ctx.restore();
}
function dot(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function glowDot(x,y,r,color){
  glow(x,y,r*3,color,.7);
  dot(x,y,r+1.3,"#2b071d");dot(x,y,r,color);dot(x,y,r*.55,"#fffce6");
}
function jet(x,y,w,length,color){
  ctx.save();ctx.translate(x,y);
  glow(0,length*.25,w*2.7,color,.75);
  var g=ctx.createLinearGradient(0,0,0,length);
  g.addColorStop(0,"#ffffff");g.addColorStop(.28,color);g.addColorStop(1,color+"00");
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-w,0);
  ctx.quadraticCurveTo(-w*.48,length*.68,0,length);
  ctx.quadraticCurveTo(w*.55,length*.68,w,0);ctx.fill();
  ctx.restore();
}
function drawLaser(b){
  ctx.save();
  ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx)+Math.PI/2);
  var color=G.powers.spread>0?"#9f89ff":"#15e6ff";
  glow(0,1,14,color,.58);
  var g=ctx.createLinearGradient(0,-10,0,27);
  g.addColorStop(0,color);g.addColorStop(1,color+"00");
  ctx.fillStyle=g;ctx.fillRect(-3,-10,6,37);
  ctx.fillStyle="#efffff";ctx.fillRect(-1.55,-10,3.1,16);
  ctx.restore();
}
function drawSpark(q){
  var r=q.size*(1-q.t/q.life*.6);
  ctx.strokeStyle=q.color;
  ctx.lineWidth=r*1.25;
  ctx.beginPath();ctx.moveTo(q.x,q.y);
  ctx.lineTo(q.x-q.vx*.038,q.y-q.vy*.038);ctx.stroke();
  dot(q.x,q.y,r*.62,"#fff7cb");
}
var powerPaths={
  spread:"M12 20V4m-3 3 3-3 3 3M8 19 3 9v5m13 5 5-10v5",
  missiles:"M4 20l4-4m-2-4C9 6 16 2 21 3c1 6-3 12-9 15zM6 12l-3-1 2-3 6-1m1 11 1 3 3-2 1-6",
  shield:"M12 2 3 6v5q0 7 9 11 9-4 9-11V6Z",
  heal:"M12 5v14M5 12h14",
  bomb:"M16 8a8 8 0 1 0 1 1l4-5m-4-1 3 1 2 3",
  magnet:"M3 4h6v10a3 3 0 0 0 6 0V4h6v10a9 9 0 0 1-18 0ZM3 9h6m6 0h6"
};
var shapes={};
for(var kind in powerPaths) shapes[kind]=new Path2D(powerPaths[kind]);
function powerIcon(key){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+powerPaths[key]+'"/></svg>';
}
function drawPower(c,now){
  var color=POWERS[c.kind].color;
  ctx.save();ctx.translate(c.x,c.y+Math.sin(now*4)*2);
  glow(0,0,34,color,.65);
  dot(0,0,17,color);dot(0,0,15,"#080c24");
  ctx.translate(-12,-12);
  ctx.strokeStyle=color;ctx.lineWidth=2.5;
  ctx.lineJoin=ctx.lineCap="round";ctx.stroke(shapes[c.kind]);
  ctx.restore();
}
function poly(points, fill, stroke){
  ctx.beginPath();
  points.forEach(function(p,i){ i ? ctx.lineTo(p[0],p[1]) : ctx.moveTo(p[0],p[1]); });
  ctx.closePath();
  if(fill){ ctx.fillStyle = fill; ctx.fill(); }
  if(stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
}

function drawShip(x,y,tilt,now,opts){
  ctx.save();
  ctx.translate(x,y);
  if(opts.shield){
    ctx.strokeStyle="#5effc6";ctx.lineWidth=2;
    dot(0,0,53,"#14ffc52a");ctx.stroke();
    ctx.lineWidth=4;
    for(var i=0;i<3;i++){
      var a=now*2+i*2.094;
      ctx.beginPath();ctx.arc(0,0,50,a,a+.7);ctx.stroke();
    }
  }
  ctx.rotate(tilt);
  glow(0,12,56,"#0099ff",.6);
  var length=(opts.focus?24:39)+Math.sin(now*46)*5;
  jet(-8.5,34,5,length,"#21e8ff");jet(8.5,34,5,length,"#21e8ff");
  if(fleet.naturalWidth) sprite(fleet,frames[0],76,0);
  else poly([[0,-33],[-33,31],[0,19],[33,31]],"#22bfff","#fff");
  if(opts.focus){
    dot(0,0,8,"#003a61");dot(0,0,6,"#fff");dot(0,0,3,"#00c9eb");
  }
  ctx.restore();
}

function drawEnemy(e,now){
  if(e.y < -65 || e.y>H+60) return;
  var def=ENEMIES[e.type],color=def.color,width=e.r*(W>940 ? 3.25 : 2.8),angle=0;
  ctx.save();ctx.translate(e.x,e.y);
  if(e.type==="scout") angle=-Math.cos(e.t*2.1+e.phase)*.2;
  if(e.type==="weaver") angle=-Math.cos(e.t*2.7+e.phase)*(e.formation && e.t<2.8 ? .12 : .45);
  if(e.type==="spinner") angle=e.t*1.45;
  if(e.type==="gunner" || e.type==="sniper") angle=aimedAngle(e.x,e.y)-Math.PI/2;
  if(e.type==="phantom") ctx.globalAlpha=.7+Math.sin(e.t*4.2)*.25;
  if(e.aim!==undefined && (e.state==="warn" || e.state==="dive" || e.state==="lock")) angle=e.aim-Math.PI/2;
  ctx.rotate(angle);
  if(e.state==="warn" || e.state==="lock"){
    ctx.save();
    ctx.strokeStyle=color;
    ctx.globalAlpha=.58;
    ctx.lineWidth=1.6;
    ctx.setLineDash([10,7]);ctx.lineDashOffset=-now*65;
    ctx.beginPath();ctx.moveTo(0,18);ctx.lineTo(0,Math.hypot(W,H));ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(0,0,width*.66,0,Math.PI*2*e.auxT/(e.type==="sniper"?.9:.6));ctx.stroke();
    ctx.restore();
  }
  glow(0,0,width*.95,color,.32);
  if(e.type!=="spinner"){
    ctx.save();ctx.rotate(Math.PI);
    var off=width*.126,back=width*(e.type==="scout" ? .31 : .41);
    var tail=(e.state==="dive"?35:15)+Math.sin(now*24+e.phase)*3;
    jet(-off,back,3.4,tail,color);jet(off,back,3.4,tail,color);
    ctx.restore();
  }
  sprite(fleet,frames[def.sprite],width,e.flashT,color);
  if(e.state==="warn" || e.state==="lock") glow(0,width*.38,19,color,.82);
  if(e.type==="spinner" && e.fireT<.55 && e.y>=e.targetY) glow(0,0,22,color,.9);
  ctx.restore();
  if(e.maxHp>=5 && e.hp<e.maxHp){
    var w=width*.86,y=e.y-width*.58-5;
    ctx.fillStyle="#040716dd";ctx.fillRect(e.x-w/2-1,y-1,w+2,6);
    ctx.fillStyle=color;ctx.fillRect(e.x-w/2,y,w*e.hp/e.maxHp,4);
  }
}
function drawBoss(b,now){
  var idx=(b.idx-1)%4;
  var color=["#ff7332","#ff4ec7","#ffbd27","#43ffba"][idx];
  ctx.save();ctx.translate(b.x,b.y);
  glow(0,0,149,color,.35);
  ctx.rotate(Math.cos(b.orbit)*.066);
  sprite(commanders,bossFrames[idx],210,b.flashT,color);
  glow(0,-3,29+Math.sin(now*6)*6,color,b.phase===3?.94:.53);
  ctx.restore();
  if(b.y>0){
    var w=Math.min(W*.73,500), x=(W-w)/2;
    ctx.save();
    ctx.fillStyle="#04081bcf";ctx.fillRect(x-3,24,w+6,12);
    ctx.fillStyle=color;ctx.fillRect(x,27,w*b.hp/b.maxHp,6);
    ctx.fillStyle="#101830";
    for(var i=1;i<3;i++) ctx.fillRect(x+w*i/3-1,26,3,8);
    ctx.textAlign="center";ctx.direction="rtl";
    ctx.font="bold 17px Arial,sans-serif";
    ctx.fillStyle="#fff";ctx.fillText(b.name,W/2,18);
    ctx.restore();
  }
}
function draw(){
  if(!G) return;
  var now = G.time;
  ctx.clearRect(0,0,W,H);
  ctx.save();
  if(!reduced && G.shake > .3) ctx.translate(rand(-G.shake,G.shake)*.6, rand(-G.shake,G.shake)*.6);
  var p = G.player;

  /* البلّورات */
  G.crystals.forEach(function(c){
    ctx.save(); ctx.translate(c.x,c.y); ctx.rotate(c.t*4);
    ctx.globalAlpha = .3; ctx.fillStyle="#22d3ee";
    ctx.beginPath(); ctx.arc(0,0,13,0,6.29); ctx.fill(); ctx.globalAlpha=1;
    poly([[0,-10],[6.5,0],[0,10],[-6.5,0]], "#0891b2", "#67e8f9");
    poly([[0,-10],[6.5,0],[0,0]], "#a5f3fc");
    ctx.restore();
  });

  /* الكبسولات */
  G.pickups.forEach(function(c){
    drawPower(c, now);
  });

  G.enemies.forEach(function(e){ drawEnemy(e, now); });
  if(G.boss) drawBoss(G.boss, now);

  /* صواريخ اللاعب */
  G.missilesArr.forEach(function(m){
    ctx.save(); ctx.translate(m.x,m.y); ctx.rotate(Math.atan2(m.vy,m.vx)+Math.PI/2);
    poly([[0,-13],[5,4],[8,10],[3,8],[-3,8],[-8,10],[-5,4]], "#831843", "#f472b6");
    glowDot(0,-3,3.4,"#f472b6");
    ctx.restore();
  });

  /* طلقات اللاعب */
  G.bullets.forEach(drawLaser);

  /* طلقات الأعداء — واضحة وخطيرة */
  G.ebullets.forEach(function(b){ glowDot(b.x,b.y,b.r*(1+Math.sin(now*12+b.x)*.12),b.color); });

  /* السفينة */
  if(!p.dead){
    if(!reduced && p.invuln > 0 && Math.sin(now*26) > .1) ctx.globalAlpha = .62;
    drawShip(p.x, p.y, p.tilt, now, { shield:G.powers.shield, focus:p.focus });
    ctx.globalAlpha = 1;
  }

  /* جسيمات وحلقات */
  G.particles.forEach(function(q){
    ctx.globalAlpha = clamp(1-q.t/q.life,0,1);
    drawSpark(q);
  });
  ctx.globalAlpha = 1;
  G.rings.forEach(function(r){
    if(r.t < 0) return;
    if(r.t<.6 && !r.thick) glow(r.x,r.y,r.max*.96,r.color,(.6-r.t)*1.5);
    ctx.globalAlpha = clamp(1-r.t,0,1)*.9;
    ctx.strokeStyle = r.color; ctx.lineWidth = r.thick ? 5*(1-r.t)+1.5 : 2.6*(1-r.t)+1;
    ctx.beginPath(); ctx.arc(r.x,r.y,r.r,0,6.29); ctx.stroke();
  });
  ctx.globalAlpha = 1;

  /* أرقام طايرة */
  ctx.textAlign="center"; ctx.direction="ltr";
  G.floaters.forEach(function(f){
    ctx.globalAlpha = clamp(1-Math.pow(f.t/f.life,2),0,1);
    ctx.font = "700 "+(f.size||14)+"px Arial, sans-serif";
    ctx.fillStyle="rgba(5,8,18,.8)"; ctx.fillText(f.txt, f.x+1, f.y+1);
    ctx.fillStyle=f.color; ctx.fillText(f.txt, f.x, f.y);
  });
  ctx.globalAlpha = 1;

  if(G.flash>0 && !reduced){
    ctx.fillStyle="rgba("+G.flashColor+","+G.flash*.45+")";
    ctx.fillRect(-30,-30,W+60,H+60);
  }
  ctx.restore();
}
