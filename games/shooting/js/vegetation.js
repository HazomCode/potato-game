// A bank of reusable branch meshes. Each bough has an upper ridge, drooping
// tips and two irregular edges. The lower faces show through the snow layer.
export function crown(T,random,palm=false,distant=false){
  const xyz=[],rgb=[],indices=[],R=random(palm?741:902);
  const vertex=(x,y,z,color,shade)=>{
    xyz.push(x,y,z);
    const c=new T.Color(color).multiplyScalar(shade);
    rgb.push(c.r,c.g,c.b);
    return xyz.length/3-1;
  };
  const layers=palm?3:distant?8:12,steps=palm?30:distant?4:12;
  for(let layer=0;layer<layers;layer++){
    const t=layer/layers,branches=palm?7:distant?6:10;
    for(let b=0;b<branches;b++){
      const a=(b+R()*.38)*Math.PI*2/branches+layer*2.39,dx=Math.cos(a),dz=Math.sin(a);
      const reach=(palm?3.55-t*1.65:1.87*(1-t*.95)**.65)*(.8+R()*.32);
      const y=palm?6.65+t*.55:1.8+5.65*t+R()*.42;
      const light=.76+R()*.3;
      const green=palm?[0x627437,0x8c913e,0x4d672e,0x708b42][(R()*4)|0]:0x1e3933;
      const top=palm?green:(R()<.68?0xd4e6ef:0x567674);
      let prev;
      for(let i=0;i<=steps;i++){
        const u=i/steps,r=reach*u;
        const mid=y+(palm?(3.4+2*t)*u-(4.8-2.9*t)*u*u:-.53*u+.34*u*u);
        const wide=(palm?.48*Math.sin(Math.PI*u)**.64:reach*(.1+.26*Math.sin(Math.PI*u)**.6))*
          (i%2?.65:1)*(i===steps?.03:1);
        const center=vertex(dx*r,mid,dz*r,top,light*(.68+u*.5));
        for(const side of [-1,1]){
          const q=side*wide*(.65+.42*R()),l=r+Math.abs(q)*(.34+R()*.7);
          vertex(dx*l-dz*q,mid-Math.abs(q)*(.52+R()*.4),dz*l+dx*q,
            palm?green:0x698884,light*(.47+.46*u));
        }
        if(prev!==undefined)indices.push(prev,prev+1,center,center,prev+1,center+1,prev,center,prev+2,center,center+2,prev+2);
        prev=center;
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

// Horizontal sack with pinched end folds, a raised seam and shaded creases.
export function sack(T){
  const p=[],colors=[],uv=[],tri=[],n=12;
  const profile=[[-.51,.06],[-.49,.40],[-.44,.81],[-.34,.95],[-.20,1.02],[0,1.04],[.2,1],[.34,.96],[.44,.81],[.49,.27],[.51,.05]];
  const soft=v=>Math.sign(v)*Math.pow(Math.abs(v),.68);
  profile.forEach(([x,k],i)=>{
    for(let j=0;j<=n;j++){
      const a=j/n*2*Math.PI,s=soft(Math.sin(a)),c=soft(Math.cos(a));
      const pleat=1+.04*Math.sin(3*a+i*2)+(Math.abs(s)<.01?.045:0);
      const y=.142*k*s*pleat+.012*Math.sin(15*x+2*a);
      p.push(x,y,.219*c*(k*.55+.45)*pleat);
      uv.push(x*2,2*j/n);
      const v=(.57+.32*s+.12*k)*(Math.abs(s)<.01?.65:1);
      colors.push(v,v,v);
      const h=i*(n+1)+j;
      if(i&&j)tri.push(h-n-2,h-1,h,h-n-2,h,h-n-1);
    }
  });
  for(const first of [0,(profile.length-1)*(n+1)])for(let j=1;j<n-1;j++){
    if(first)tri.push(first,first+j+1,first+j);else tri.push(first,first+j,first+j+1);
  }
  const geo=new T.BufferGeometry();
  for(const [key,data,size] of [["position",p,3],["color",colors,3],["uv",uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
  geo.setIndex(tri);geo.computeVertexNormals();
  return geo;
}

// A continuous skyline with several receding ridges, instead of isolated cones.
export function ridge(T,random){
  const R=random(487);
  const p=[],col=[],idx=[],n=300,rows=11;
  for(let belt=0;belt<2;belt++){
    const start=p.length/3,noise=Array.from({length:n},()=>R()-.5);
    for(let i=0;i<=n;i++){
      const a=2*Math.PI*i/n;
      const height=34+belt*45+Math.sin(a*11+3*belt)*10+Math.cos(23*a)*4+noise[i%n]*11+12*Math.cos(a*4);
      for(let j=0;j<=rows;j++){
        const t=j/rows,r=122+88*belt+t*53+noise[i%n]*21+R()*4;
        const y=t*height+(R()-.5)*6-4;
        p.push(Math.cos(a)*r,y,Math.sin(a)*r);
        const snow=t>.72+noise[i%n]*.32+R()*.18;
        const c=new T.Color(snow?0xb8c7da:belt?0x647588:0x364356).multiplyScalar(.72+R()*.38);
        col.push(c.r,c.g,c.b);
        const k=start+i*(rows+1)+j;
        if(i&&j)idx.push(k-rows-2,k-1,k,k-rows-2,k,k-rows-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(p,3));geo.setAttribute("color",new T.Float32BufferAttribute(col,3));
  geo.setIndex(idx);geo.computeVertexNormals();return geo;
}
