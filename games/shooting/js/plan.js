// Bake north-up architecture once. Movable actors and pickups are drawn live.
export function planOf(W){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=1024;
  const ctx=canvas.getContext("2d"),k=497/W.bounds;
  ctx.fillStyle="#101718";ctx.fillRect(0,0,1024,1024);
  ctx.translate(512,512);ctx.scale(k,k);
  const b=W.bounds;
  ctx.fillStyle=W.def.id==="frostbite"?"#657079":"#554c3d";
  ctx.fillRect(-b,-b,2*b,2*b);ctx.strokeStyle="#ede0c4";ctx.lineWidth=.38;ctx.strokeRect(-b,-b,2*b,2*b);
  for(const {x,z,w,d} of W.roads){ctx.fillStyle="#333334";ctx.fillRect(x-w/2,z-d/2,w,d)}
  for(const {x,z,w,d} of W.rooms){
    ctx.fillStyle="#1b1e1e";ctx.fillRect(x-w/2,z-d/2,w,d);
  }
  for(let i=-80;i<=80;i+=10){
    if(Math.abs(i)>b)continue;
    ctx.fillStyle="#ffffff0c";ctx.fillRect(i,-b,.14,2*b);ctx.fillRect(-b,i,2*b,.14);
  }
  if(W.radarEdges){
    ctx.beginPath();ctx.strokeStyle="#ffefd3";ctx.lineWidth=.36;
    for(const [x,z,u,v] of W.radarEdges){ctx.moveTo(x,z);ctx.lineTo(u,v);}
    ctx.stroke();
  }
  for(const c of W.colliders){
    if(c.bottom>1.6||c.top<.35||c.tag==="barrel")continue;
    const w=c.maxX-c.minX,d=c.maxZ-c.minZ;
    ctx.fillStyle=c.tag==="tree"?"#92a272":c.top>=2?"#f9ebd0":c.tag==="sandbag"?"#bd9561":"#857d6d";
    if(c.tag==="tree"||c.tag==="fountain"){
      ctx.beginPath();ctx.arc((c.minX+c.maxX)/2,(c.minZ+c.maxZ)/2,c.tag==="tree"?1.2:w*.56,0,Math.PI*2);ctx.fill();
    }else ctx.fillRect(c.minX,c.minZ,Math.max(.43,w),Math.max(.43,d));
  }
  for(const r of W.ramps){
    const w=r.maxX-r.minX,d=r.maxZ-r.minZ;
    ctx.strokeStyle="#dcc49b";ctx.lineWidth=.16;ctx.strokeRect(r.minX,r.minZ,w,d);
    ctx.fillStyle="#dcc49b";for(let i=1;i<10;i++)if(r.axis==="x")ctx.fillRect(r.minX+w*i/10,r.minZ,.17,d);else ctx.fillRect(r.minX,r.minZ+d*i/10,w,.17);
  }
  return canvas;
}

export function drawPlan(ctx,size,W,P,enemies,range,allies=[]){
  ctx.drawImage(W.plan,0,0,size,size);
  const k=size*497/1024/W.bounds;
  ctx.save();ctx.translate(size/2,size/2);
  for(const item of W.pickups)if(item.ready){
    ctx.fillStyle=item.type==="ammo"?"#ffb14d":item.type==="armor"?"#75caff":"#75f599";
    ctx.fillRect(item.pos.x*k-5,item.pos.z*k-5,10,10);
  }
  for(const e of enemies)if(!e.dead&&e.pos.distanceTo(P.pos)<=range){
    ctx.beginPath();ctx.arc(e.pos.x*k,e.pos.z*k,6,0,Math.PI*2);ctx.fillStyle="#ff5139";ctx.fill();
  }
  for(const a of allies)if(!a.dead){
    ctx.beginPath();ctx.arc(a.pos.x*k,a.pos.z*k,8,0,Math.PI*2);
    ctx.fillStyle="#40dcff";ctx.fill();ctx.strokeStyle="#00243c";ctx.lineWidth=2;ctx.stroke();
  }
  ctx.translate(P.pos.x*k,P.pos.z*k);ctx.rotate(-P.yaw);
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,size*.09,-2.15,-1);ctx.fillStyle="#8de6ff4d";ctx.fill();
  ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(-12,12);ctx.lineTo(0,7);ctx.lineTo(12,12);ctx.closePath();
  ctx.fillStyle="#a6f3ff";ctx.strokeStyle="#0e1920";ctx.lineWidth=4;ctx.stroke();ctx.fill();
  ctx.restore();
}
