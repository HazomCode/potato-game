// The exterior and interior kits use the same plaster, trim, brass pinstripes
// and bilingual enamel signs. Keep each location's purpose and palette.
export const districts={
  dustline:{paint:"#efbb85",trim:"#246066",accent:"#a4492d",labels:[["دار البريد","POST OFFICE"],["سوق التمر","DATE MARKET"],["السرايا","OUTPOST"]]},
  sector9:{paint:"#deb88c",trim:"#285865",accent:"#b04c2c",labels:[["ورش الصيانة","WORKSHOPS"],["مصنع النسيج","TEXTILE MILL"],["مخزن ٩","DEPOT 09"]]},
  frostbite:{paint:"#ece5d2",trim:"#2d525a",accent:"#a54130",labels:[["نزل الجبل","RIDGE LODGE"],["محطة الرصد","OBSERVATORY"],["مركز الإنقاذ","RESCUE"]]},
  harbor:{paint:"#f1d3a4",trim:"#1a556b",accent:"#146d70",labels:[["جمارك الميناء","CUSTOMS"],["رصيف ٣","PIER 03"],["مكتب الشحن","FREIGHT"]]},
  arsenal:{paint:"#f4ca98",trim:"#24525b",accent:"#9f432e",labels:[["الترسانة","ARSENAL"],["مخازن","STORES"],["الاستلام","RECEIVING"]]},
  cabin:{paint:"#efdbaf",trim:"#385c49",accent:"#91452c",labels:[["محطة الجبل","RIDGE STATION"],["غرفة المولدات","POWER ROOM"],["الصيانة","SERVICE"]]},
  hospital:{paint:"#fff4db",trim:"#237370",accent:"#a13b30",labels:[["الاستقبال","RECEPTION"],["الطوارئ","EMERGENCY"],["العيادات","CLINICS"]]}
};

function sheet(T,w,h,draw){
  const canvas=document.createElement("canvas");
  canvas.width=w;canvas.height=h;draw(canvas.getContext("2d"),w,h);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  return tex;
}

export function enamel(T,theme,index){
  const [title,caption]=theme.labels[index],bg=index===1?theme.accent:theme.trim;
  const map=sheet(T,768,192,(g,w,h)=>{
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    const sheen=g.createLinearGradient(0,0,0,h);
    sheen.addColorStop(0,"#ffffff40");sheen.addColorStop(.6,"#ffffff00");sheen.addColorStop(1,"#17110e42");
    g.fillStyle=sheen;g.fillRect(0,0,w,h);
    g.strokeStyle="#f3dca5";g.lineWidth=4;g.strokeRect(8,8,w-16,h-16);
    for(const x of [24,w-24])for(const y of [25,h-25]){
      g.fillStyle="#1e202099";g.fillRect(x-6,y-4,12,12);g.fillStyle="#d7cdb8";g.fillRect(x-4,y-4,8,8);
    }
    g.textAlign="center";g.fillStyle="#fff5d8";g.font="bold 81px Arial, sans-serif";
    g.direction="rtl";g.fillText(title,w/2,99,w-85);g.direction="ltr";
    g.fillStyle="#f6d598";g.font="bold 38px Arial, sans-serif";g.fillText(caption,w/2,159);
    g.fillRect(60,143,105,4);g.fillRect(w-165,143,105,4);
    for(let i=0;i<1200;i++){
      g.fillStyle=i%3?"#18161130":"#f0eecc2a";
      g.fillRect(i*197.31%w,(i*i*27.61)%h,i%6,1.3);
    }
  });
  return new T.MeshStandardMaterial({map,roughness:.54,metalness:.08,emissiveMap:map,emissive:0x575048});
}

// Fit new finishes to actual geometry. Props, windows, trim, stairs and
// machinery retain their own source UVs. Projection works on rotated walls.
export function interiorKit(T,A,def){
  const theme=districts[def.id],clinic=def.id==="hospital",depot=def.id==="arsenal";
  const mats={},side=T.DoubleSide;
  const surface=(name,base,paint,draw)=>{
    const map=sheet(T,1024,1024,(g,w,h)=>{
      g.fillStyle=paint;g.fillRect(0,0,w,h);
      draw(g,w,h);
      g.globalCompositeOperation="multiply";g.globalAlpha=.78;
      g.drawImage(base.map.image,0,0,w,h);
      g.globalCompositeOperation="source-over";g.globalAlpha=1;
    });
    const mat=new T.MeshStandardMaterial({map,side,roughness:name==="floor"&&clinic?.61:.9});
    if(base.normalMap){mat.normalMap=base.normalMap;mat.normalScale.setScalar(.58);}
    mat.userData.kind="concrete";mat.name="district-"+name;
    mats[name]=mat;
  };
  surface("wall",A.M.plaster,theme.paint,(g,w,h)=>{
    const y=clinic?772:800;
    g.fillStyle=theme.trim;g.fillRect(0,y,w,h-y);
    if(clinic){
      g.fillStyle="#aed1be";g.fillRect(0,y+19,w,h-y-42);
      g.fillStyle="#44645478";
      for(let i=0;i<w;i+=64)g.fillRect(i,y+19,2,h-y-42);
      for(let i=y+21;i<h;i+=48)g.fillRect(0,i,w,2);
    }else{
      g.fillStyle="#ffffff38";g.fillRect(0,y+12,w,5);
      g.fillStyle="#0d1a2544";
      for(let i=0;i<w;i+=depot?256:42)g.fillRect(i,y+18,3,h-y);
    }
    g.fillStyle=theme.accent;g.fillRect(0,y-14,w,6);
    g.fillStyle="#443e38";g.fillRect(0,h-25,w,25);
    g.fillStyle="#e4b779";g.fillRect(0,h-26,w,3);
    const ao=g.createLinearGradient(0,h,0,h-145);
    ao.addColorStop(0,"#1f1b1990");ao.addColorStop(1,"#1f1b1900");g.fillStyle=ao;g.fillRect(0,h-145,w,145);
    // A high-level band below the actual roof of each building.
    g.fillStyle=theme.trim;g.fillRect(0,h-(clinic?5.49:depot?5.7:4.91)*160,w,26);
  });
  surface("floor",A.M.concrete,clinic?"#fff5dc":depot?"#d8bb96":"#ccb18b",(g,w,h)=>{
    const count=clinic?8:depot?2:4,n=w/count;
    for(let x=0;x<count;x++)for(let y=0;y<count;y++){
      const u=x*n,v=y*n;
      g.fillStyle=(x+y)%2?"#55422d19":"#ffffff0b";g.fillRect(u,v,n,n);
      g.lineWidth=4;g.strokeStyle="#3c393352";g.strokeRect(u,v,n,n);
      g.strokeStyle="#fff5df55";g.lineWidth=2;g.strokeRect(u+3,v+3,n-6,n-6);
      if(clinic){
        g.save();g.translate(u,v);g.rotate(.7854);g.fillStyle=theme.trim;g.fillRect(-12,-12,24,24);g.restore();
      }else if(!depot){
        g.fillStyle="#5043339a";for(const i of [11,n-11])for(const j of [11,n-11])g.fillRect(u+i,v+j,6,6);
      }
    }
  });
  surface("roof",A.M.concrete,clinic?"#fcf5de":"#c7b397",(g,w,h)=>{
    g.fillStyle="#594c403e";for(let x=0;x<w;x+=128)g.fillRect(x,0,5,h);
    for(let y=0;y<h;y+=clinic?128:512)g.fillRect(0,y,w,4);
  });
  function classify(name,p,q,r,n){
    const lo=Math.min(p.y,q.y,r.y),hi=Math.max(p.y,q.y,r.y);
    if(Math.abs(n.y)>.997&&hi-lo<.035){
      if(Math.abs(lo)<.04||depot&&Math.abs(lo-3.36)<.08)return "floor";
      if(Math.abs(hi-(clinic?5.94:depot?6.07:5.27))<.12)return "roof";
    }
    // The hospital bakes glazing and curtains into the same atlas as walls.
    if(Math.abs(n.y)>.045||lo<-.05||hi>8.15||name==="Debris")return "";
    if(clinic)return hi>5.89||(lo<.02&&hi>3.9&&hi<4)?"wall":"";
    if(!depot)return lo<.08&&hi>5?"wall":"";
    if(hi-lo>1.68&&(lo<.05||lo>2.25||hi>5.9))return "wall";
    return "";
  }
  function project(g,kind){
    const pos=g.attributes.position;
    const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2);
    if(kind==="wall"){
      // Project by the geometric face, independent of smoothed vertex normals.
      const index=g.index.array;
      for(let i=0;i<index.length;i+=3){
        const a=index[i],b=index[i+1],c=index[i+2];
        const dx=pos.getX(b)-pos.getX(a),dz=pos.getZ(b)-pos.getZ(a);
        const ex=pos.getX(c)-pos.getX(a),ez=pos.getZ(c)-pos.getZ(a);
        const alongX=Math.max(Math.abs(dx),Math.abs(ex))>=Math.max(Math.abs(dz),Math.abs(ez));
        for(const j of [a,b,c])uv.setXY(j,(alongX?pos.getX(j):pos.getZ(j))/5.8,pos.getY(j)/6.4);
      }
    }else{
      const scale=kind==="floor"?(clinic?5.6:5):7;
      for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/scale,pos.getZ(i)/scale);
    }
    g.setAttribute("uv",uv);
    g.deleteAttribute("tangent");
  }
  return {mats,classify,project};
}

// Mount signs on continuous wall panels only. Check the corners and both
// edges for openings. Keep all fittings above character head height.
export function fitInterior(T,W){
  const theme=districts[W.def.id],walls=W.occluders.filter(o=>o.material.name==="district-wall");
  const box=new T.BoxGeometry(1,1,1),face=new T.PlaneGeometry(3.12,.78);
  const frame=new T.MeshStandardMaterial({color:0x353c3c,roughness:.53,metalness:.32});
  const bulb=new T.MeshBasicMaterial({color:W.def.id==="hospital"?0xe4f9ff:0xffedc9});
  const signs=[],lights=[],plates=[];
  function bar(group,x,y,z,w,h,d,mat){
    const m=new T.Mesh(box,mat);
    m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);
  }
  const ray=new T.Raycaster(),along=new T.Vector3(),test=new T.Vector3();
  function panel(p,yaw){
    const dir=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
    ray.set(p.clone().setY(2.85),dir);ray.far=21;
    const hit=ray.intersectObjects(walls,false)[0];
    if(!hit||hit.distance<2)return false;
    const q=hit.point,n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    n.y=0;n.normalize();if(n.dot(dir)>0)n.negate();
    if(n.dot(dir)>-.33||signs.some(v=>v.distanceToSquared(q)<85))return false;
    along.set(n.z,0,-n.x);ray.far=.46;
    const back=n.clone().negate();
    for(const x of [-1.6,-.8,0,.8,1.6])for(const y of [-.42,.42]){
      test.copy(q).addScaledVector(n,.4).addScaledVector(along,x);test.y+=y;
      ray.set(test,back);
      const support=ray.intersectObjects(walls,false)[0];
      if(!support||Math.abs(support.distance-.4)>.035)return false;
    }
    const group=new T.Group(),id=signs.length%theme.labels.length;
    group.name="district-sign";group.position.copy(q).addScaledVector(n,.05);group.rotation.y=Math.atan2(n.x,n.z);
    bar(group,0,0,0,3.2,.86,.1,frame);
    const label=new T.Mesh(face,plates[id]??=enamel(T,theme,id));
    label.position.z=.055;group.add(label);
    bar(group,0,.49,.07,1.65,.11,.19,frame);bar(group,0,.464,.168,1.55,.048,.02,bulb);
    W.group.add(group);signs.push(q);
    return true;
  }
  W.group.updateMatrixWorld(true);
  const [x,z,yaw]=W.def.spawn;
  const spawn=new T.Vector3(x,0,z);
  const points=[spawn,...W.waypoints].sort((a,b)=>a.distanceToSquared(spawn)-b.distanceToSquared(spawn));
  for(const p of points){
    if(lights.length<24&&lights.every(v=>p.distanceToSquared(v)>77)){
      const height=x=>W.terrain.ceiling(x,p.z,.08,2.4);
      const h=height(p.x);
      if(h>3.8&&h<7&&[-1,1].every(dx=>Math.abs(height(p.x+dx)-h)<.04)){
        bar(W.group,p.x,h-.086,p.z,2.21,.17,.51,frame);
        bar(W.group,p.x,h-.184,p.z,2.12,.06,.41,bulb);
        lights.push(p);
      }
    }
    if(signs.length>=15&&lights.length>=24)break;
    if(signs.length>=15||signs.some(v=>p.distanceToSquared(v)<42))continue;
    for(const a of [.44,-.44,0,Math.PI/2,-Math.PI/2,Math.PI])if(panel(p,yaw+a))break;
  }
}
