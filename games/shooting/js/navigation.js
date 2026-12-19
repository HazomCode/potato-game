// Columns hold all walkable levels, so a room and its roof can share X/Z.
// Keep edge checks consistent with the simulation's footprint and step height.
export function buildRoutes({THREE,W,AI,P,deploying,resetPlayer,headroomAt,colliderCandidates,rampHeightAt,supportHeight}){
  const step=Math.min(AI.cellSize,.7),half=Math.ceil(W.bounds/step),side=2*half+1;
  const columns=Array.from({length:side*side},()=>[]),cells=[];
  const r=AI.radius+.025, height=AI.height;
  const [ex,ez]=W.def.extent||[W.bounds,W.bounds];
  const key=(x,z)=>(Math.round(z/step)+half)*side+Math.round(x/step)+half;
  const overlap=(b,x,z,d)=>x+d>b.minX&&x-d<b.maxX&&z+d>b.minZ&&z-d<b.maxZ;
  for(let iz=-half;iz<=half;iz++)for(let ix=-half;ix<=half;ix++){
    const x=ix*step,z=iz*step;
    if(Math.abs(x)>ex-r||Math.abs(z)>ez-r)continue;
    const levels=[0];
    for(const b of colliderCandidates(x,z,r+1)){
      if(b.dead||b.top>6.5||!overlap(b,x,z,r))continue;
      if(b.top<=AI.step||["ceiling","catwalk","platform","dock","hatch","deck"].includes(b.tag))levels.push(b.top);
    }
    for(const b of W.ramps)if(overlap(b,x,z,.06)){
      levels[0]=rampHeightAt(b,x,z);
    }
    if(W.terrain)W.terrain.query(1,x-r,x+r,0,14,z-r,z+r,(lo,hi,f)=>{
      if(f.walkable&&hi>.001&&hi-lo<.85)levels.push(hi);
    });
    const column=columns[key(x,z)];
    levels.sort((a,b)=>b-a);
    for(const y of levels){
      if(column.some(v=>v.p.y-y<.08)||!headroomAt(x,z,y,height,r))continue;
      const v={p:new THREE.Vector3(x,y,z),id:cells.length,adj:[]};
      column.push(v);cells.push(v);
    }
  }

  const gap=AI.step+.005;
  function connects(a,b){
    if(Math.abs(a.y-b.y)>gap*2)return false;
    const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
    const y=supportHeight(x,z,r,Math.min(a.y,b.y),AI.step);
    if(Math.abs(a.y-y)>gap||Math.abs(b.y-y)>gap||!headroomAt(x,z,y,height,r))return false;
    for(const ramp of W.ramps)if(overlap(ramp,x,z,.06)&&rampHeightAt(ramp,x,z)>y+gap)return false;
    return true;
  }
  for(const a of cells){
    const col=key(a.p.x,a.p.z);
    for(const d of [1,side,side+1,side-1])for(const b of columns[col+d]||[]){
      if(d===side-1||d===side+1){
        const near=v=>Math.abs(v.p.y-a.p.y)<gap&&Math.abs(v.p.y-b.p.y)<gap;
        if(!columns[col+side]?.some(near)||!columns[col+d-side]?.some(near))continue;
      }
      if(connects(a.p,b.p)){a.adj.push(b.id);b.adj.push(a.id);}
    }
  }
  function nearest(p,reachable=false){
    let best,dist=Infinity;
    function visit(v){
      if(reachable&&!v.linked)return;
      const d=v.p.distanceToSquared(p);
      if(d<dist){best=v;dist=d;}
    }
    const center=key(p.x,p.z);
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)columns[center+j*side+i]?.forEach(visit);
    if(dist>step*step*2.25)cells.forEach(visit);
    return best;
  }
  const queue=new Int32Array(cells.length),prev=new Int32Array(cells.length);
  function search(start,goal){
    prev.fill(-1);
    let head=0,tail=1;
    queue[0]=start.id;prev[start.id]=start.id;
    while(head<tail){
      const k=queue[head++];
      if(k===goal?.id)break;
      for(const next of cells[k].adj)if(prev[next]<0){prev[next]=k;queue[tail++]=next;}
    }
  }
  // Prefer the component containing the most authored GLB floor samples.
  if(deploying&&W.terrain){
    const components=[];
    for(const v of cells){
      if(v.component)continue;
      const component=[],stack=[v];v.component=component;components.push(component);
      while(stack.length)for(const j of stack.pop().adj){
        if(cells[j].component)continue;
        cells[j].component=component;stack.push(cells[j]);
      }
    }
    for(const p of W.waypoints){
      const cell=nearest(p);
      if(cell.p.distanceToSquared(p)<1)cell.component.push(p);
    }
    const primary=components.sort((a,b)=>b.length-a.length)[0];
    if(primary?.length&&nearest(P.pos).component!==primary){
      W.def.spawn=W.selectSpawn(primary);resetPlayer();
    }
  }
  search(nearest(P.pos));
  for(const v of cells)v.linked=prev[v.id]>=0;
  const reachable=p=>nearest(p,true).p.distanceToSquared(p)<1.12**2;
  W.waypoints=W.waypoints.filter(reachable);
  W.covers=W.covers.filter(c=>reachable(c.pos));
  if(!W.waypoints.length)W.waypoints=cells.filter(v=>v.linked).map(v=>v.p);
  // A few connected upper landings and interiors supplement authored spawn points.
  // Keep spawn and cover selection on their original, verified floor samples.
  W.patrolPoints=[...W.waypoints];
  for(const room of W.rooms){
    const p=new THREE.Vector3(room.x,0,room.z),v=nearest(p,true);
    if(v.p.distanceToSquared(p)<2)W.patrolPoints.push(v.p);
  }
  const landings=[];
  for(const v of cells){
    if(!v.linked||v.p.y<1.1||v.adj.length<6||landings.length>=24)continue;
    if(landings.every(p=>p.distanceToSquared(v.p)>81))landings.push(v.p);
  }
  W.patrolPoints.push(...landings);
  function route(a,b){
    const from=nearest(a,true),to=nearest(b,true);
    search(from,to);
    const path=[];
    for(let i=to.id;i!==from.id&&i>=0;i=prev[i])path.push(cells[i].p);
    return path;
  }
  return {route,nearest};
}
