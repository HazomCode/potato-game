// Coordinates are shared by the street plan, physical walls and map overlay.
// Each entry is centre X/Z, width, depth and number of storeys.
const blocks=[
  [-64,-65,25,19,2],[-36,-67,20,19,3],[-9,-70,22,18,1],[22,-66,30,19,2],[61,-68,22,16,3],
  [-62,-42,28,13,1],[-31,-44,22,17,2],[0,-43,24,14,3],[28,-42,14,16,2],[65,-42,21,21,1],
  [-69,-3,13,22,3],[-43,-9,22,17,2],[-12,1,16,31,2],[14,3,18,28,2],[32,-7,9,15,1],[63,-7,23,24,2],
  [-46,15,19,18,1],[-27,12,10,17,3],[31,15,10,15,2],[68,22,16,22,3],
  [-68,37,14,21,2],[-32,33,24,13,2],[21,33,25,13,1],[52,39,12,15,2],
  [-36,62,16,25,2],[-15,64,18,22,2],[16,64,20,24,3],[34,70,10,14,1],[62,63,27,19,2]
];
export function settlement(api){
  const {T,W,M,block,addBox,flat,plain,cyl,addCollider,beam,stairs,crate,crateStack,barrel,
    truck,pickup,sandbags,windowRow,random,utilityPole,wires,groundMark,lampPost,tree,paintedTex,cached}=api;
  function tint(base,color){
    const mat=base.clone();mat.color.setHex(color);return mat;
  }
  const box=(...args)=>addBox(W.group,...args);
  function sign(name,color){
    const tex=paintedTex(512,96,(g,w,h)=>{
      g.fillStyle=color;g.fillRect(0,0,w,h);g.strokeStyle="#e7d4a0";g.lineWidth=3;g.strokeRect(7,7,w-14,h-14);
      g.textAlign="center";g.fillStyle="#fff4cf";g.font="bold 52px Arial";g.fillText(name,w/2,63);
      const R=random(225);g.fillStyle="#25191336";
      for(let i=0;i<1700;i++)g.fillRect(R()*w,R()*h,R()*4,R()*2);
    });
    return new T.MeshStandardMaterial({map:tex,roughness:.8});
  }

  // Cut apertures out of the mesh itself. Only the spans between openings
  // and their sills/lintels are submitted to collisions and weapon raycasts.
  function shell(x,z,w,d,h,mat,o={}){
    const urban=!!o.trim,low=o.terrace,ceil=Math.min(h-.25,3.36);
    const street=W.street,lot=W.rooms.length;
    if(street)mat=street.finishes[lot%4];
    const frame=o.trim||(street?(lot%3===1?street.accent:street.trim):M.metalDark),lintel=o.bunker?2.24:2.62;
    const wall=(x,z,w,d,y,top,m=mat,tag="wall")=>{
      if(w>.001&&d>.001&&top>y)block(x,z,w,top-y,d,m,{y,tag});
    };
    W.rooms.push({x,z,w,d});
    const door=o.roller?4.6:2.6;
    for(let face=0;face<4;face++){
      const across=face<2,s=face%2?1:-1,len=across?w:d;
      const span=(a,b,y,top,m=mat,tag="wall")=>{
        const at=(a+b)/2;
        if(across)wall(x+at,z+s*(d/2-.18),b-a,.36,y,top,m,tag);
        else wall(x+s*(w/2-.18),z+at,.36,b-a,y,top,m,tag);
      };
      const detail=(u,y,offset,width,height,depth,m)=>{
        if(across)box(x+u,y,z+s*(d/2+offset),width,height,depth,m);
        else box(x+s*(w/2+offset),y,z+u,depth,height,width,m);
      };
      const gap=across?Math.min(door/2,len*.19):1.18;
      const edge=len/2-(across?0:.36);
      const hasWindow=len>=9.8;
      for(const dir of [-1,1]){
        const side=(a,b,y,top,m)=>dir<0?span(-b,-a,y,top,m):span(a,b,y,top,m);
        if(hasWindow&&!(low&&face===1&&dir===1)){
          const u=(edge+gap)/2,r=Math.min((edge-gap)*.28,1.26);
          side(gap,u-r,0,lintel);side(u+r,edge,0,lintel);
          side(u-r,u+r,0,1.03);
          detail(dir*u,1.03,-.13,r*2+.14,.11,.56,M.concrete);
          if((urban||street)&&(across||street||Math.abs(x)<24)){
            for(const j of [-1,1])detail(dir*u+j*(r+.27),1.83,.065,.5,1.55,.12,frame);
          }
        }else side(gap,edge,0,lintel);
        detail(dir*(gap+.065),lintel/2,-.16,.13,lintel,.48,frame);
      }
      span(-edge,edge,lintel,ceil);
      detail(0,lintel+.07,-.15,gap*2+.32,.16,.5,frame);
      if(street){
        detail(0,ceil-.1,.035,len,.19,.17,frame);
        for(const dir of [-1,1]){
          detail(dir*(edge+gap)/2,.19,.015,edge-gap,.38,.07,frame);
          detail(dir*(edge+gap)/2,.43,.018,edge-gap,.053,.085,street.ivory);
        }
        if((across?s*z:s*x)<0&&h>3.8){
          const width=o.roller?5.25:3.6;
          if(!(o.bunker&&across)){
            detail(0,lintel+.22,.72,width,.14,1.6,frame);
            detail(0,lintel+.085,1.51,width,.23,.09,frame);
            for(let j=-3;j<=3;j++)detail(j*width/7,lintel+.08,1.56,width/15,.24,.028,street.ivory);
            if(o.snow)detail(0,lintel+.32,.72,width,.1,1.6,M.snowCap);
          }
          const panel=new T.Mesh(cached("street-panel",()=>new T.PlaneGeometry(1,.25)),street.signs[lot%3]);
          panel.scale.setScalar(o.bunker?2.9:3.7);
          panel.position.set(x+(across?0:s*(w/2+.065)),o.bunker?2.86:3.49,z+(across?s*(d/2+.065):0));
          panel.rotation.y=across?(s>0?0:Math.PI):s*Math.PI/2;W.group.add(panel);
        }
      }
      if(urban){
        detail(0,ceil-.11,.035,len,.18,.19,M.concrete);
        if(!across&&s*x<0&&h>5&&Math.abs(x)<27){
          box(x+s*(w/2+.74),2.99,z,1.5,.12,4.45,frame,{rz:-s*.17});
          detail(0,2.76,1.48,4.45,.24,.09,frame);
          for(let j=-3;j<=3;j++)detail(j*.65,2.76,1.53,.21,.24,.032,M.concrete);
          if(o.sign){
            const board=new T.Mesh(cached("signboard",()=>new T.PlaneGeometry(4.6,.86)),o.sign);
            board.rotation.y=s*Math.PI/2;board.position.set(x+s*(w/2+.07),3.92,z);W.group.add(board);
          }
          detail(-len*.27,4.17,.48,3.77,.18,1.18,M.concrete);
          for(const y of [4.65,5.03])detail(-len*.27,y,.98,3.7,.06,.06,frame);
          for(let j=-3;j<=3;j++)detail(-len*.27+j*.6,4.62,.98,.06,.9,.06,frame);
          cyl(W.group,x+s*(w/2+.1),h/2,z+len*.43,.068,.08,h,M.metalDark,{seg:8});
        }
        if(across){
          box(x,2.94,z+s*(d/2+.68),4,.09,1.45,frame,{rx:s*.19});
          detail(0,2.72,1.4,4,.21,.07,frame);
          for(let j=-2;j<=2;j++)detail(j*.8,2.72,1.44,.17,.21,.03,M.concrete);
          if(o.sign){
            const board=new T.Mesh(cached("signboard",()=>new T.PlaneGeometry(4.6,.86)),o.sign);
            board.rotation.y=s>0?0:Math.PI;board.position.set(x,3.9,z+s*(d/2+.08));W.group.add(board);
          }
        }
      }
    }
    wall(x,z,w,d,ceil,h,mat,"ceiling");
    flat(x,z,w-.14,d-.14,M.concreteDark,{y:.069});
    // Staggered partition, shelves and a counter, kept clear of the two central aisles.
    if(w>11&&d>10){
      const sx=x-w*.235,sz=z-d*.21;
      wall(sx,sz,.22,d*.29,0,ceil,M.concrete,"partition");
      if(w>=14&&d>=14){
        // Two connected side rooms with offset doors and an open main passage.
        wall(x-w*.36,z-d*.047,w*.25,.22,0,ceil,mat,"partition");
        wall(x+w*.26,z+d*.2,.22,d*.28,0,ceil,mat,"partition");
        wall(x+w*.27,z+d*.06,w*.39,.22,0,ceil,mat,"partition");
        wall(x-w*.24,z+d*.26,.23,d*.2,0,ceil,M.concrete,"partition");
      }
      wall(x+w*.35,z+d*.235,w*.16,.72,0,1.02,M.wood,"counter");
      box(x+w*.35,1.04,z+d*.235,w*.16+.14,.085,.86,M.concrete);
      crate(x-w*.34,z+d*.31,1.03);
      for(const y of [.74,1.48,2.2])box(x+w/2-.62,y,z-d*.34,.54,.09,1.9,frame);
    }
    box(x,ceil-.055,z,1.65,.1,.27,M.glassLit,{cast:false});
    if(!urban)return;
    const R=random(500+x*12+z);
    const roof=low?M.concrete:M.roofTar;
    box(x,h+.035,z,w+.26,.07,d+.26,roof);
    for(let y=5.16;y<h-.45;y+=3.24){
      for(const s of [-1,1]){
        windowRow(x,y,z+s*(d/2+.05),1,0,w,false,R,0,s);
        windowRow(x+s*(w/2+.05),y,z,0,1,d,false,R,s,0);
        if(w>12){
          const bx=x+s*w*.27;
          box(bx,y-.85,z+s*(d/2+.55),4.7,.18,1.23,M.concrete);
          for(const dy of [-.45,-.12])box(bx,y+dy,z+s*(d/2+1.1),4.6,.06,.07,frame);
          for(let i=-3;i<=3;i++)box(bx+i*.75,y-.44,z+s*(d/2+1.1),.06,.78,.07,frame);
        }
      }
    }
    for(const s of [-1,1]){
      wall(x+s*(w/2-.14),z,.28,d,h,h+.74,mat,"parapet");
      if(s===1&&low){
        const ax=x+w*.28;
        const l=w*.78-1.32,r=w*.22-1.32;
        wall(x-w/2+l/2,z+d/2-.14,l,.28,h,h+.74,mat,"parapet");
        wall(x+w/2-r/2,z+d/2-.14,r,.28,h,h+.74,mat,"parapet");
        stairs(ax,z+d/2+3.65,0,-1,2.55,h,7.3,M.concreteDark,{open:true});
      }else wall(x,z+s*(d/2-.14),w,.28,h,h+.74,mat,"parapet");
    }
    const tx=x-w*.27,tz=z-d*.25;
    cyl(W.group,tx,h+.88,tz,.96,.98,1.75,M.darkSteel,{seg:16,occlude:true});
    for(const y of [.23,1.46,1.79])cyl(W.group,tx,h+y,tz,1,1,.11,M.metal,{seg:16});
    if(low)addCollider(tx,tz,1.9,1.9,h+1.8,h,"tank");
    if(R()>.4){
      const pole=x+w*.29;
      beam(W.group,pole,h,z,pole,h+3.8,z,.052,M.darkSteel);
      for(let i=0;i<3;i++)beam(W.group,pole-.8,h+3+i*.28,z,pole+.8,h+3+i*.28,z,.048,M.steel);
    }
  }
  function town(){
    const g=W.group,R=random(4382);
    const stucco=[0xfff8e9,0xf3c49e,0xffe6ca,0xb9d0ca,0xdca17e,0xfff6de].map(c=>tint(M.plaster,c));
    const trim=[0x23595d,0x803426,0x375068,0x586039].map(c=>plain(c,.72));
    const signs=[sign("مخبز الحارة","#773728"),sign("قهوة البلد","#20534c"),sign("سوق النخيل","#214959"),sign("ورشة النور","#874223")];
    const dust=tint(M.concrete,0xe2d4bc);
    flat(0,0,169,169,dust,{y:.01});
    const road=(x,z,w,d,y=.022)=>{
      flat(x,z,w,d,M.asphalt,{y});W.roads.push({x,z,w,d});
    };
    road(0,51,9,66);road(-55,7,9,76);road(42,0,9,166);road(-20,-45,7,70);
    road(0,-26,168,9,.028);road(0,46,166,6,.029);road(0,23,42,8,.03);
    road(-5,-54,42,3,.03);
    // Interrupted curbs, faded lane paint and stops at side streets.
    for(const x of [0,42,-55]){
      const lo=x===0?27:x===42?-80:-19,hi=x===-55?41:81;
      for(let z=lo;z<hi;z+=5){
        if(Math.abs(z-46)<6||Math.abs(z+26)<7)continue;
        groundMark(x,z,.13,2.45,0xf5e8ce,.65,.047);
        for(const s of [-1,1]){
          box(x+s*4.54,.105,z,.28,.21,4.95,M.concrete);
          groundMark(x+s*4.12,z,.105,4.92,0xedce91,.58,.05);
        }
      }
    }
    for(const [x,z] of [[0,52],[42,51],[42,-19],[-55,-19]])
      for(let i=-4;i<=4;i++)groundMark(x+i*.88,z,.44,2.7,0xf5edd7,.64,.055);
    blocks.forEach(([x,z,w,d,f],i)=>{
      const terrace=f===1&&[2,5,9,22].includes(i);
      shell(x,z,w,d,3.24*f+.4,stucco[(i*5+Math.floor(i/5))%6],
        {trim:trim[(i+Math.floor(i/5))%4],terrace,sign:f>1?signs[i%4]:null});
    });
    // A colonnade, tiled fountain and shaded public square to the south.
    const stone=stucco[0];
    for(const [x,z,r] of [[-6,30,3.2],[-62,64,6.5]]){
      cyl(g,x,.32,z,r,r+.24,.64,M.concreteDark,{seg:32,occlude:true});
      cyl(g,x,.72,z,r+.14,r+.14,.21,stone,{seg:32,occlude:true});
      cyl(g,x,.84,z,r-.21,r-.21,.06,trim[0],{seg:32});
      cyl(g,x,1.54,z,.44,.71,1.35,stone,{occlude:true});
      cyl(g,x,2.18,z,1.42,.52,.42,stone,{seg:20,occlude:true});
      cyl(g,x,2.51,z,.24,.38,.4,M.brass);
      addCollider(x,z,r*1.7,r*1.7,.86,0,"fountain");addCollider(x,z,1.2,1.2,2.68,0,"column");
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,dx=Math.sin(a),dz=Math.cos(a);
      const x=-62+11*dx,z=64+11*dz;
      cyl(g,x,2,z,.41,.55,4,stone,{occlude:true});addCollider(x,z,1,1,4,0,"column");
      box(x,4,z,5.99,.46,1.12,stone,{ry:a,occlude:true});
      box(x,.26,z,1.3,.52,1.3,M.concreteDark);
    }
    for(const [x,z] of [[-5.3,59],[5.3,69],[5.6,40],[-15,23],[4,24],[36,31],[48,-18],[-50,-18],[-52,42],[-46,52],[-47,75],[34,-31],[55,19],[6,-21],[-25,-22],[22,-54]]){
      tree(x,z,.86+R()*.36,{palm:true});
    }
    // Hanging cables, yard trucks, warehouse cover and supply routes.
    for(const [x,list] of [[-5.3,[78,55,42,24]],[37.1,[73,49,22,-3,-22,-40,-65]],[-49.9,[40,22,0,-19]]]){
      const poles=list.map(z=>utilityPole(x,z,Math.PI/2));
      for(let i=1;i<poles.length;i++)wires(poles[i-1],poles[i]);
    }
    for(const [x,z] of [[5,52],[3,8],[48,55],[36,-22],[-60,26],[-42,-20],[-14,-32]])lampPost(x,z,{angle:1.6,light:false});
    truck(-2.35,39,Math.PI/2,{color:0x856b4a,cargo:"rust"});
    truck(44.3,-6,-Math.PI/2,{cargo:"slate"});truck(-57,6,Math.PI/2,{cargo:"olive"});
    truck(13,-28,0,{cargo:"sand"});truck(-29,45,0,{cargo:"none"});
    for(const [x,z,a,l] of [[-3,54,"x",3.8],[3.3,30,"z",4],[0,12,"x",4.5],[-28,-25,"z",5],
      [-51,-3,"x",5],[37,6,"x",6],[51,17,"z",6],[0,-30,"x",5],[-54,54,"x",5],[-19,-10,"z",4],[41,55,"x",6]])
      sandbags(x,z,a,l);
    for(const [x,z] of [[3,57],[-11,41],[50,24],[-20,23],[-48,34],[31,-19],[-12,-21],[21,-51],[37,54],[-42,-26]]){
      crateStack(x,z,Math.floor(R()*3));barrel(x-1.4,z+.1,true);
    }
    for(const [x,z,type] of [[-15,65,"ammo"],[17,64,"health"],[-58,46,"armor"],[-32,34,"ammo"],[62,64,"armor"],
      [20,34,"health"],[-44,-8,"health"],[-10,2,"armor"],[54,14,"ammo"],[-32,-43,"health"],[1,-42,"ammo"],[61,-67,"health"]])pickup(type,x,z);
    for(const s of [-1,1]){
      block(0,s*83.7,168,4.8,.65,stone);block(s*83.7,0,.65,4.8,168,stone);
      for(let a=-82;a<91;a+=14){
        const rise=6+Math.floor(R()*6)*2;
        box(a,rise/2,s*93,13,rise,13,stucco[(R()*6)|0],{cast:false});
        box(s*93,rise/2,a,12,rise,13,stucco[(R()*6)|0],{cast:false});
        windowRow(a,rise-2,s*86.4,1,0,13,false,R,0,-s);
        windowRow(s*86.9,rise-2,a,0,1,13,false,R,-s,0);
      }
    }
  }
  return {shell,town};
}
