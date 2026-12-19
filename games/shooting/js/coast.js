// Town only. Slice before generating mip levels so lower LODs can't bleed
// between unrelated surfaces. Retain the decoded pixels, never GPU textures.
const sources=new WeakMap();
export async function loadCoast(world){
  const previous=sources.get(world);
  if(previous?.every(Boolean))return;
  const jobs=["facades","street"].map(async (name,index)=>{
    if(previous?.[index])return previous[index];
    const url=new URL("../textures/coast/"+name+".webp",import.meta.url);
    const r=await fetch(url);
    if(!r.ok)throw Error(name+" HTTP "+r.status);
    const img=await createImageBitmap(await r.blob());
    try{
      if(img.width!==1024||img.height!==1024)throw Error(name+" atlas dimensions");
      return Array.from({length:4},(_,i)=>{
        const c=document.createElement("canvas");c.width=c.height=512;
        const g=c.getContext("2d"),x=(i%2)*512,y=(i>>1)*512;
        // Skip the white separator. Facade widths are cropped in UV space.
        const inset=name==="street"?3:0;
        g.drawImage(img,x+inset,y+inset,512-inset*2,512-inset*2,0,0,512,512);
        if(name==="street"&&i===0){
          // Replace the sample's crosswise lane paint with adjacent paving.
          // Road markings are projected in world space at intersections.
          g.drawImage(c,0,102,512,72,0,218,512,72);
          const fade=g.createLinearGradient(0,0,512,0);
          fade.addColorStop(0,"#ff6b8a18");fade.addColorStop(.22,"#d7657700");
          fade.addColorStop(.48,"#f6a15d13");fade.addColorStop(.78,"#6668a000");
          fade.addColorStop(1,"#3fe0e812");
          g.fillStyle=fade;g.fillRect(0,0,512,512);
        }
        return c;
      });
    }finally{img.close?.();}
  });
  const decoded=await Promise.allSettled(jobs);
  for(const item of decoded)if(item.status==="rejected")console.warn("Town texture fallback",item.reason);
  if(decoded.some(item=>item.value))sources.set(world,decoded.map(item=>item.value));
}

export function coastalArt({T,W,M,plain,paintedTex,random,addBox,cyl,cached}){
  const [fronts,surfaces]=sources.get(W)||[],g=W.group;
  const box=(...args)=>addBox(g,...args);
  function finish(image,name,fallback,scale,roughness,repeat=false){
    if(!image)return fallback;
    const map=new T.CanvasTexture(image);
    map.name="coast/"+name;map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=W.mapQuality==="low"?4:8;
    map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
    map.generateMipmaps=true;
    if(repeat)map.wrapS=map.wrapT=T.RepeatWrapping;
    const mat=new T.MeshStandardMaterial({map,roughness});
    mat.userData.texScale=scale;
    return mat;
  }
  const facades=["coral","lagoon","ivory","steel"].map((name,i)=>
    finish(fronts?.[i],name,M.plaster,4,.71));
  const asphalt=finish(surfaces?.[0],"asphalt",M.asphalt,9,.46,true);
  const tiles=finish(surfaces?.[1],"tiles",M.concrete,2.72,.78,true);
  const barrier=finish(surfaces?.[2],"jersey",M.concrete,2,.84,true);
  const cargo=finish(surfaces?.[3],"cargo",M.crate,1,.65);
  if(surfaces){
    tiles.color.setHex(0xd6c6bf);cargo.userData.kind="wood";
    asphalt.envMapIntensity=.46;
    // One PBR pass. Screen-facing grazing highlights broken up by the
    // asphalt grain, without rendering a second view or a reflection probe.
    asphalt.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <emissivemap_fragment>",`
        #include <emissivemap_fragment>
        float grazing = 1.0 - abs(dot(normal,normalize(vViewPosition)));
        float grain = clamp((diffuseColor.r - 0.025) * 13.0,0.0,1.0);
        float lane = fract(vMapUv.x + 0.018 * grain);
        vec3 glint = vec3(1.0,0.38,0.14)*exp(-64.0*pow(abs(lane-0.56),2.0));
        glint += vec3(0.12,0.84,1.0)*exp(-180.0*pow(abs(lane-0.86),2.0));
        glint += vec3(1.0,0.12,0.25)*exp(-180.0*pow(abs(lane-0.11),2.0));
        totalEmissiveRadiance += 0.078 * grazing * grazing * grain * glint;
      `);
    };
  }
  const coral=0xff6b8a,cyan=0x3fe0e8;
  const enamel=plain(0xffe6ce,.62),bronze=plain(0x634b45,.45,.28);
  const glass=plain(0x344e62,.22,.24);
  const railing=plain(0x7ab6c4,.18,.18,{transparent:true,opacity:.52,depthWrite:false});
  const amber=plain(0xffdf9a,.34,0,{emissive:0xffbb66,emissiveIntensity:2.3});
  const gold=plain(0xdfaa67,.5,.24);
  const paint=[0xd0994b,0xbdb1a9].map(color=>new T.MeshBasicMaterial({
    color,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  function mark(x,z,w,d,y,gold=false){
    const m=new T.Mesh(cached("coast-line",()=>new T.PlaneGeometry()),paint[gold?0:1]);
    m.rotation.x=-Math.PI/2;m.scale.set(w,d,1);m.position.set(x,y,z);g.add(m);
  }
  const neon=[coral,cyan].map(color=>plain(color,.46,.02,{
    emissive:color,emissiveIntensity:1.85
  }));
  const lampHalo=new T.SpriteMaterial({
    map:paintedTex(64,64,(p,w,h)=>{
      const light=p.createRadialGradient(32,32,0,32,32,32);
      light.addColorStop(0,"#fff6d6c0");light.addColorStop(.3,"#ffb8695c");
      light.addColorStop(1,"#ff935200");p.fillStyle=light;p.fillRect(0,0,w,h);
    }),
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.68
  });
  const names=["MIRAGE","PALM CLUB","SOLANA","THE TIDE"];
  const signs=names.map((name,i)=>{
    const map=paintedTex(512,96,(p,w,h)=>{
      const ink=i%2?"#3FE0E8":"#FF6B8A";
      p.fillStyle="#292537";p.fillRect(0,0,w,h);
      p.strokeStyle=ink;p.lineWidth=2;p.strokeRect(5,5,w-10,h-10);
      p.textAlign="center";p.fillStyle="#fff3d8";p.font="bold 49px sans-serif";
      p.shadowColor=ink;p.shadowBlur=13;
      for(let j=0;j<3;j++)p.fillText(name.split("").join(" "),w*.5,65,435);
    });
    return new T.MeshBasicMaterial({map});
  });
  // A soft emissive fringe in the strip texture replaces a full-screen
  // bloom pass. Alpha blending is confined to the narrow hero strips.
  const halos=[coral,cyan].map(color=>{
    const map=paintedTex(8,64,(p,w,h)=>{
      const a=p.createLinearGradient(0,0,0,h);
      for(const [k,alpha] of [[0,0],[.35,.14],[.5,.55],[.65,.14],[1,0]])
        a.addColorStop(k,"rgba(255,255,255,"+alpha+")");
      p.fillStyle=a;p.fillRect(0,0,w,h);
    });
    return new T.MeshBasicMaterial({map,color,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  });
  // Source intervals for each storey, measured from the top of a tile.
  const cuts=[[33,478,142,260,375],[28,502,78,178,273,366],
    [7,505,77,179,276,370],[4,508,47,172,275,392]];
  function facade(x,z,w,d,h,face,lot,frame,detail){
    const across=face<2,s=face%2?1:-1,len=across?w:d;
    const hero=(!across&&s*x<0&&Math.abs(x)<28)||(across&&Math.abs(z-46)<24);
    const id=lot===25?0:lot===26?1:(lot+face)%4;
    const [left,right,...rows]=cuts[id],light=neon[id%2];
    const yaw=across?(s>0?0:Math.PI):s*Math.PI/2;
    function panel(mat,u,y,offset,width,height,uv){
      const geom=new T.PlaneGeometry(width,height);
      if(uv){
        const [a,b,c,d]=uv,coords=geom.attributes.uv;
        for(let i=0;i<4;i++)coords.setXY(i,(a+(b-a)*coords.getX(i))/512,
          1-(d+(c-d)*coords.getY(i))/512);
      }
      const m=new T.Mesh(geom,mat);
      m.position.set(x+(across?u:s*(w/2+offset)),y,z+(across?s*(d/2+offset):u));
      m.rotation.y=yaw;m.receiveShadow=true;g.add(m);
    }
    const top=h+.74,base=3.36;
    const levels=Math.round((h-.4)/3.24)-1;
    const bays=Math.max(1,Math.round(len/11)),bay=len/bays;
    if(levels){
      for(let j=0;j<bays;j++){
        const u=(j+.5)*bay-len/2;
        for(let level=0;level<levels;level++){
          const line=rows.length-1-level%(rows.length-1);
          panel(facades[id],u,base+(level+.5)*3.24,.019,bay,3.24,
            [left,right,rows[line-1]+1,rows[line]-1]);
        }
      }
      detail(0,base,.11,len+.08,.25,.31,enamel);
      detail(0,top-.12,.105,len+.09,.23,.26,frame);
      if(hero){
        for(let l=0;l<levels;l++){
          const y=base+l*3.24;
          detail(0,y+2.99,.18,len,.12,.4,enamel);
          for(let j=0;j<bays;j++){
            const u=(j+.5)*bay-len/2;
            for(const k of [-1,1])detail(u+k*(bay/2-.07),y+1.57,.064,.14,2.97,.13,enamel);
            if((l+j)%2===0){
              const span=bay*.77;
              detail(u,y+.08,.47,span,.16,1,frame);
              panel(railing,u,y+.5,.91,span,.69);
              detail(u,y+.88,.9,span+.06,.058,.08,enamel);
              for(const k of [-1,0,1])detail(u+k*span*.49,y+.52,.95,.046,.76,.055,bronze);
            }
          }
        }
        detail(len*.33,top-.32,.21,.64,1.62,.48,enamel);
        detail(len*.33,(top+base)/2,.48,.089,top-base+.72,.08,light);
        detail(0,top-.32,.26,len,.061,.063,light);
        panel(halos[id%2],0,top-.32,.302,len,.82);
      }
    }
    // Only the solid lintel and window surrounds get trim. Keep the
    // original room apertures and rooftop stair exits entirely unobstructed.
    if(len>=9.8){
      const edge=len/2-(across?0:.36),gap=across?1.30:1.18;
      const u=(edge+gap)*.5,r=Math.min((edge-gap)*.28,1.26);
      for(const k of [-1,1]){
        detail(k*u,2.65,.1,2*r+.39,.14,.38,enamel);
        detail(k*u,.94,.074,2*r+.26,.085,.19,frame);
        if(hero){
          // Tiled dado and fluted piers stop at the original window jambs.
          detail(k*u,.34,.026,edge-gap,.58,.07,frame);
          detail(k*u,.66,.06,edge-gap,.064,.11,gold);
          for(const side of [-1,1]){
            detail(k*u+side*(r+.16),1.77,.14,.115,1.72,.09,enamel);
          }
        }
      }
    }
    if(hero||across){
      const width=Math.min(4.6,len*.61);
      if(hero){
        for(const k of [-1,1]){
          const post=k*(across?1.68:1.56);
          detail(post,2,.097,.26,.69,.19,bronze);
          detail(post,2,.20,.145,.52,.11,amber);
          detail(post,2.34,.19,.33,.08,.33,gold);
        }
      }
      if(across)box(x,2.99,z+s*(d/2+.68),width,.115,1.46,frame,{rx:s*.18});
      else box(x+s*(w/2+.68),2.99,z,1.46,.115,width,frame,{rz:-s*.18});
      detail(0,2.79,1.38,width,.21,.085,frame);
      detail(0,2.86,1.439,width,.044,.04,light);
      if(hero)for(let j=-4;j<=4;j++)detail(j*width/9,2.76,1.43,width/18,.129,.03,enamel);
      detail(0,3.62,.17,3.92,.765,.35,bronze);
      panel(signs[id],0,3.62,.354,3.88,.728);
      if(hero)panel(halos[id%2],0,2.86,1.48,width,.48);
    }
  }

  // Only the distant, closed backdrop uses full-height facade panels.
  // The playable blocks above always use aperture-safe storey intervals.
  function skyline(){
    if(!fronts)return;
    for(const side of [-1,1]){
      for(const [x,width,levels] of [[-36,17,3],[-12,14,2],[41,16,3],[68,18,2]]){
        const height=levels*12,z=side*108;
        box(x,height/2,z,width,height,13,enamel,{cast:false});
        for(let j=0;j<levels;j++){
          const id=x<0?3:2,[lo,hi,...rows]=cuts[id];
          const geo=cached("coast-tower"+id,()=>{
            const geo=new T.PlaneGeometry(),uv=geo.attributes.uv;
            for(let i=0;i<uv.count;i++)uv.setXY(i,(lo+(hi-lo)*uv.getX(i))/512,
              1-(uv.getY(i)?rows[0]:rows.at(-1))/512);
            return geo;
          });
          const m=new T.Mesh(geo,facades[id]);m.scale.set(width,12,1);
          m.position.set(x,j*12+6,z-side*6.55);
          m.rotation.y=side>0?Math.PI:0;g.add(m);
        }
        box(x,height+.92,z,width*.61,1.84,7,bronze,{cast:false});
      }
    }
  }
  function lantern(x,z){
    // Reuse a post collider. Diffuse globes need no extra point lights.
    cyl(g,x,4,z,.072,.155,8,bronze,{seg:10});
    cyl(g,x,.34,z,.21,.27,.68,bronze,{seg:10});
    for(const y of [.7,4.33,7.91])cyl(g,x,y,z,.18,.18,.12,gold,{seg:10});
    const glow=new T.Sprite(lampHalo);
    glow.position.set(x+.22,4.7,z+.18);glow.scale.setScalar(2.65);g.add(glow);
    for(const y of [4.7,8.3]){
      cyl(g,x,y,z,.196,.139,.61,amber,{seg:8,cast:false});
      cyl(g,x,y+.35,z,.064,.28,.14,bronze,{seg:8});
    }
  }
  function condenser(x,y,z){
    box(x,y+.58,z,2.2,1.03,1.26,enamel);
    for(const s of [-1,1]){
      box(x,y+.61,z+.64*s,1.92,.77,.04,bronze,{cast:false});
      for(let j=-2;j<=2;j++)box(x,y+.59+j*.135,z+.678*s,1.9,.032,.05,M.steel,{cast:false});
    }
    cyl(g,x,y+1.13,z,.51,.51,.10,M.darkSteel,{seg:12,cast:false});
  }

  // The exact original crate, trunk and sandbag ray meshes stay registered.
  // Rendering the replacement skin never changes a weapon trace.
  function crates(){
    if(!surfaces)return;
    const cube=cached("coast-crate",()=>new T.BoxGeometry());
    for(const mesh of W.occluders){
      if(mesh.material!==M.crate)continue;
      const {width,height,depth}=mesh.geometry.parameters;
      const skin=new T.Mesh(cube,cargo);
      skin.scale.set(width,height,depth);skin.position.copy(mesh.position);
      skin.quaternion.copy(mesh.quaternion);skin.castShadow=skin.receiveShadow=true;
      mesh.visible=false;
      g.add(skin);
    }
  }
  function jersey(group,length){
    group.children.find(o=>o.isInstancedMesh).removeFromParent().dispose();
    const geo=cached("coast-barrier"+length,()=>{
      const profile=[[-.40,0],[-.40,.19],[-.19,.51],[-.13,1.01],[.13,1.01],[.19,.51],[.40,.19],[.40,0]];
      const path=new T.Shape(profile.map(([z,y])=>new T.Vector2(-z,y)));
      const m=new T.ExtrudeGeometry(path,{depth:length,bevelEnabled:false});
      m.translate(0,0,-length/2).rotateY(Math.PI/2);
      const {position:p,uv,normal}=m.attributes;
      for(let i=0;i<p.count;i++){
        const u=Math.abs(normal.getX(i))>.5?p.getZ(i)+.5:p.getX(i)*.5+length*.25;
        uv.setXY(i,u,Math.abs(normal.getY(i))>.9?p.getZ(i)+.5:p.getY(i)*.98);
      }
      return m;
    });
    const mesh=new T.Mesh(geo,barrier);
    mesh.name="Jersey";mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    for(const s of [-1,1])addBox(group,s*(length/2-.26),.87,0,.125,.085,.326,neon[0],{cast:false});
  }
  const palm=makePalm({T,W,M,random,paintedTex,cached});
  return {asphalt,tiles,facade,condenser,jersey,crates,palm,mark,lantern,skyline,
    coupe:parent=>coupe({T,M,plain,cyl,addBox,glass,neon},parent)};
}

// A tapered ring mesh follows the trunk's bend. Most of the lean starts
// above head height so the base remains on the original collision centre.
function makePalm({T,W,M,random,paintedTex,cached}){
  const bark=paintedTex(128,512,(p,w,h)=>{
    const r=random(865);
    p.fillStyle="#735243";p.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=16){
      p.fillStyle="#443439";p.fillRect(0,y,w,3);
      for(let x=0;x<w;x+=2){
        p.fillStyle=r()>.45?"#a0775699":"#392a2588";p.fillRect(x,y+r()*6,2,2+r()*11);
      }
    }
  });
  bark.wrapT=T.RepeatWrapping;
  const trunk=new T.MeshStandardMaterial({map:bark,roughness:.94});
  const plume=paintedTex(512,256,(p,w,h)=>{
    const r=random(430);
    p.fillStyle="#737438";p.fillRect(0,126,w,4);
    for(let side of [-1,1])for(let i=0;i<60;i++){
      const x=8*i,u=x/w;
      const len=side*(.68+r()*.32)*119*Math.pow(Math.sin(Math.PI*u),.65);
      const tip=Math.min(w,x+32+62*u);
      p.fillStyle=["#365531","#4f7136","#809042","#315231","#6b813b"][(r()*5)|0];
      p.beginPath();p.moveTo(x,128);p.quadraticCurveTo(x+9,128+len*.74,tip,128+len);
      p.quadraticCurveTo(x+25,128+len*.68,x+13,128);p.fill();
    }
  });
  const leaves=new T.MeshStandardMaterial({map:plume,roughness:.87,side:T.DoubleSide,alphaTest:.44});
  function geometry(crown){
    const pos=[],uv=[],idx=[],r=random(986);
    function join(a,b){idx.push(a,b,b+1,a,b+1,a+1);}
    if(!crown){
      for(let j=0;j<=14;j++){
        const t=j/14,radius=.31-.16*t+.026*(j%2);
        for(let s=0;s<=10;s++){
          const theta=s*Math.PI/5,k=pos.length/3;
          pos.push(.88*t*t*t+radius*Math.cos(theta),9.15*t,radius*Math.sin(theta));
          uv.push(s/10,t*2);
          if(j&&s)join(k-12,k-1);
        }
      }
    }else for(let j=0;j<21;j++){
      const a=2.4*j,dx=Math.cos(a),dz=Math.sin(a),tier=j%3;
      const length=(3.6-.65*tier)*(.85+r()*.32),rise=3.5+tier*.7+r();
      for(let i=0;i<=9;i++){
        const u=i/9,k=pos.length/3;
        for(const side of [-1,1]){
          const d=length*u,width=side*(.69+.04*r());
          pos.push(.88+dx*d-dz*width,9.1+rise*u-(5.3-tier*1.27)*u*u+width*.19,dz*d+dx*width);
          uv.push(u,side===1?1:0);
        }
        if(i)join(k-2,k);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();return geo;
  }
  return group=>{
    for(const o of [...group.children]){
      if(W.occluders.includes(o))o.visible=false;
      else o.removeFromParent();
    }
    for(const crown of [false,true]){
      const mesh=new T.Mesh(cached("avenue"+crown,()=>geometry(crown)),crown?leaves:trunk);
      mesh.name=crown?"Fronds":"Palm";mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
    }
  };
}

function coupe({T,M,plain,cyl,addBox,glass,neon},carrier){
  const car=new T.Group();car.name="Coastal coupe";car.position.set(-1.36,1.21,0);carrier.add(car);
  const paint=plain(0x269dae,.27,.48),chrome=plain(0xb5c2cb,.34,.72);
  const box=(...args)=>addBox(car,...args);
  const shell=(points,depth,mat)=>{
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:.045,bevelThickness:.04,bevelSegments:2});
    geo.translate(0,0,-depth/2);
    const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;car.add(m);
  };
  shell([[-2.23,.33],[2.2,.33],[2.28,.55],[2.07,.66],[.6,.8],[-2.23,.77]],1.85,paint);
  shell([[-1.67,.77],[-.98,1.26],[.12,1.28],[.86,.76]],1.58,glass);
  box(-.42,1.335,0,1.23,.065,1.61,paint);
  box(-2.24,.63,0,.085,.14,1.72,neon[0]);
  box(2.25,.48,0,.084,.18,1.83,M.metalDark);
  for(const s of [-1,1]){
    box(2.23,.607,s*.64,.115,.08,.49,neon[1]);
    box(-.71,1.03,s*.84,.064,.51,.065,paint);
    box(-.18,.70,s*.982,.24,.043,.03,chrome);
    box(-.45,.795,s*.84,1.85,.037,.028,chrome);
    box(.56,.89,s*.974,.23,.1,.18,paint);
    box(0,.474,s*.984,4.44,.045,.024,chrome);
    for(const x of [-1.47,1.48]){
      cyl(car,x,.36,s*.895,.36,.36,.28,M.tire,{rx:Math.PI/2,seg:20});
      cyl(car,x,.36,s*1.04,.226,.226,.04,chrome,{rx:Math.PI/2,seg:16});
      cyl(car,x,.36,s*1.07,.19,.19,.029,M.metalDark,{rx:Math.PI/2,seg:12});
      for(let j=0;j<4;j++)box(x,.36,s*1.095,.36,.034,.02,chrome,{rz:j*Math.PI/4,cast:false});
    }
  }
}
