// AABBs are only the broad phase for imported level triangles. Clip each
// candidate to the body's footprint on the other two axes, then sweep the
// remaining interval. The same query handles ceilings, landings and walls.
const stride=3, cell=2;
const a=new Float64Array(24),b=new Float64Array(24);
function clip(src,dst,n,axis,edge,sign){
  let count=0;
  for(let j=n-3,i=0;i<n;j=i,i+=stride){
    const from=src[j+axis]-edge,to=src[i+axis]-edge;
    if((from*sign>=0)!==(to*sign>=0)){
      const t=from/(from-to);
      for(let k=0;k<3;k++)dst[count++]=src[j+k]+t*(src[i+k]-src[j+k]);
    }
    if(to*sign>=0)for(let k=0;k<3;k++)dst[count++]=src[i+k];
  }
  return count;
}

export function terrainIndex(){
  const cells=new Map(),key=(x,z)=>x*4096+z;
  let serial=0;
  function add(p,q,r){
    const minX=Math.min(p.x,q.x,r.x),minZ=Math.min(p.z,q.z,r.z),bottom=Math.min(p.y,q.y,r.y);
    const maxX=Math.max(p.x,q.x,r.x),maxZ=Math.max(p.z,q.z,r.z),top=Math.max(p.y,q.y,r.y);
    if(top<-.05)return;
    const ax=q.x-p.x,ay=q.y-p.y,az=q.z-p.z,bx=r.x-p.x,by=r.y-p.y,bz=r.z-p.z;
    const ny=az*bx-ax*bz;
    const walkable=Math.abs(ny)>.54*Math.hypot(ay*bz-az*by,ny,ax*by-ay*bx);
    const face={walkable,minX,maxX,minZ,maxZ,bottom,top,stamp:0,
      points:[p.x,p.y,p.z,q.x,q.y,q.z,r.x,r.y,r.z]};
    for(let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)
      for(let z=Math.floor(minZ/cell);z<=Math.floor(maxZ/cell);z++){
        const id=key(x,z);
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(face);
      }
  }

  // axis 0, 1, 2 = x, y, z. Return early when the visitor finds a blocker.
  const empty=[];
  function query(axis,x0,x1,y0,y1,z0,z1,visit){
    const stamp=++serial;
    const u=axis===0?1:0,v=axis===2?1:2;
    for(let x=Math.floor(x0/cell);x<=Math.floor(x1/cell);x++)
      for(let z=Math.floor(z0/cell);z<=Math.floor(z1/cell);z++)
        for(const f of cells.get(key(x,z))||empty){
          if(f.stamp===stamp)continue;
          f.stamp=stamp;
          if(f.maxX<x0||f.minX>x1||f.top<y0||f.bottom>y1||f.maxZ<z0||f.minZ>z1)continue;
          let n=clip(f.points,b,9,u,u?y0:x0,1);
          n=clip(b,a,n,u,u?y1:x1,-1);
          n=clip(a,b,n,v,v===1?y0:z0,1);
          n=clip(b,a,n,v,v===1?y1:z1,-1);
          if(!n)continue;
          let low=Infinity,high=-Infinity;
          for(let i=axis;i<n;i+=3){low=Math.min(low,a[i]);high=Math.max(high,a[i]);}
          if(high<(axis===0?x0:axis===1?y0:z0)||low>(axis===0?x1:axis===1?y1:z1))continue;
          if(visit(low,high,f))return true;
        }
    return false;
  }
  function blocked(x,z,r,y,h){
    const d=r-.0001;
    return query(1,x-d,x+d,y+.002,y+h-.002,z-d,z+d,()=>true);
  }
  function floor(x,z,r,limit){
    let y=0;
    query(1,x-r,x+r,0,limit,z-r,z+r,(_,high)=>{if(high<=limit)y=Math.max(y,high);});
    return y;
  }
  function ceiling(x,z,r,feet){
    let y=Infinity;
    query(1,x-r,x+r,feet,Infinity,z-r,z+r,low=>{if(low>=feet)y=Math.min(y,low);});
    return y;
  }
  function sweep(p,isX,end,r,h,step){
    const at=isX?p.x:p.z,dir=Math.sign(end-at);
    const lo=Math.min(at,end)-r,hi=Math.max(at,end)+r,d=r-.0001;
    let limit=end,face=null;
    query(isX?0:2,isX?lo:p.x-d,isX?hi:p.x+d,p.y+step+.002,p.y+h-.002,
      isX?p.z-d:lo,isX?p.z+d:hi,(low,high,f)=>{
        const plane=dir>0?low-r:high+r;
        if((plane-at)*dir>=-.0005&&(limit-plane)*dir>0){limit=plane;face=f;}
      });
    return {limit,face};
  }
  return {add,blocked,floor,ceiling,sweep,query};
}
