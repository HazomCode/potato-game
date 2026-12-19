// District streets use the same modular facade treatment and street signs
// as the indoor sectors. Decorative meshes never span a playable entrance.
import {districts,enamel} from "./sector-art.js?v=patrol-20261219";

export function dressStreet(build,{T,W,M,cached,addBox,block,plain,beam,pine,flat,groundMark}){
  return ()=>{
    const id=W.def.id,theme=districts[id],g=W.group;
    const snow=id==="frostbite",port=id==="harbor",mill=id==="sector9",desert=id==="dustline";
    const trim=plain(theme.trim,.6,.13),accent=plain(theme.accent,.63,.05);
    const ivory=plain(0xffebc4),signs=theme.labels.map((_,i)=>enamel(T,theme,i));
    const colors=[theme.paint,"#f0dfbb",snow?"#becbd2":"#d4e2cb",mill?"#d39a75":"#eab891"];
    const finishes=colors.map(t=>{const m=M.plaster.clone();m.color.set(t);return m;});
    const box=(...args)=>addBox(g,...args);
    W.street={trim,accent,ivory,signs,finishes};
    build();
    W.street=null;

    // The approach is different in every sector. The two supporting
    // piers share the same extents with movement, radar and sight rays.
    const [z,r]=desert?[33.5,5.5]:mill?[29,5.8]:snow?[34,5.65]:[28.2,5.12];
    const width=2*r,top=desert?7.3:snow?5.8:6.25;
    const board=(x,y,z,w,m,ry=0)=>{
      const obj=new T.Mesh(cached("street-panel",()=>new T.PlaneGeometry(1,.25)),m);
      obj.position.set(x,y,z);obj.rotation.y=ry;obj.scale.setScalar(w);g.add(obj);
    };
    const pillar=desert?1.19:port?.95:.62;
    for(const s of [-1,1]){
      const x=s*r;
      block(x,z,pillar,top,1.1,snow?M.wood:mill?trim:finishes[0],{tag:"pier"});
      for(const y of [.25,.67,top-.5,top]){
        box(x,y,z,pillar+.24,y===.25?.5:.18,1.32,y===.67||y===top?trim:M.concrete);
      }
      for(const face of [-1,1]){
        box(x,2.71,z+face*.56,pillar*.59,3.66,.05,port?trim:desert?accent:M.hazard);
        box(x,3.77,z+face*.7,.37,.61,.22,M.metalDark);
        box(x,3.78,z+face*.82,.29,.49,.06,M.glassLit,{cast:false});
        for(const y of [3.66,3.88])box(x,y,z+face*.865,.34,.03,.035,M.steel);
      }
      if(port){
        box(x,top+.64,z,.74,1.3,.74,trim);
        box(x,top+1.34,z,.85,.15,.85,ivory);
        box(x,top+1.58,z,.36,.35,.36,M.glassLit);
      }
    }
    if(desert){
      // A shallow horseshoe of limestone blocks on either side of the arch.
      const a=r-pillar/2;
      const shape=new T.Shape();
      shape.moveTo(-a,3.12);shape.quadraticCurveTo(-a,5.48,0,6.22);
      shape.quadraticCurveTo(a,5.48,a,3.12);shape.lineTo(a,top);shape.lineTo(-a,top);shape.closePath();
      const geom=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:12});
      const arch=new T.Mesh(geom,finishes[1]);arch.position.z=z-.5;arch.castShadow=arch.receiveShadow=true;
      g.add(arch);W.occluders.push(arch);
      for(const s of [-1,1])for(const face of [-1,1]){
        const point=t=>[s*a*(1-t*t),3.12+4.72*t-1.62*t*t,z+face*.53];
        for(let i=0;i<13;i++){
          beam(g,...point(i/13),...point((i+1)/13),.23,i%2?ivory:accent);
        }
      }
      for(let x=-5.8;x<6;x+=.85)box(x,top+.23,z,.47,.48,.88,finishes[0]);
    }else if(snow){
      for(const s of [-1,1]){
        beam(g,0,top+2.42,z,(r+1)*s,top-.07,z,.39,M.wood);
        for(const y of [0,.13]){
          box((r+1)*s/2,top+1.3+y,z,r+1.46,.14,2.17,y?M.snowCap:trim,{rz:-s*.358});
        }
        beam(g,s*r,top-2,z,s*(r-2),top,z,.32,M.wood);
        beam(g,0,top,z,s*3.4,top+1.2,z,.19,M.wood);
      }
      box(0,top+1.15,z,.25,2.3,.26,M.wood);
      box(0,top,z,width+.6,.37,.57,M.wood);
    }else{
      for(const f of [-1,1]){
        for(const y of [top-1.1,top+.1])box(0,y,z+f*.39,width,.18,.22,trim);
        for(let i=0;i<14;i++){
          const x=-r+width*i/14;
          beam(g,x,top-(i%2?1.1:0),z+f*.39,x+width/14,top-(i%2?0:1.1),z+f*.39,.105,accent);
        }
      }
      if(port){
        for(let j=0;j<25;j++)box((j-12)*.47,top+.26,z,.46,.15,2.2,j%2?ivory:trim);
      }else{
        for(const s of [-1,1])for(const y of [top-.77,top-.24]){
          box(s*3.89,y,z,2.62,.22,.25,M.metal);
        }
      }
    }
    const by=desert?6.84:snow?top-.17:top-.48;
    box(0,by,z,4.95,1.31,1.18,trim,{occlude:true});
    for(const s of [-1,1])board(0,by,z+s*.602,4.85,signs[0],s<0?Math.PI:0);

    // Curbs and markings follow the same lane widths as the tactical map.
    const edge=desert?4.74:snow?5:4.68;
    W.roads.push({x:0,z:0,w:2*edge,d:106});
    if(desert||snow)W.roads.push({x:0,z:desert?-6:-14,w:snow?80:105,d:8});
    if(port){
      flat(0,0,edge*2,105,M.asphalt,{y:.022});
      for(let phase=-48;phase<50;phase+=6)groundMark(0,phase,.18,2.5,0xfff4d4,.84,.065);
      for(const x of [-19,19])W.roads.push({x,z:0,w:8,d:106});
    }
    for(let k=-49;k<=49;k+=4){
      if(Math.abs(k-(snow?-14:-6))<6||Math.abs(k-21)<4)continue;
      for(const s of [-1,1]){
        groundMark(s*(edge-.26),k,.105,3.96,0xffcf78,.81,.068);
        if(!snow)box(s*edge,.095,k,.25,.19,3.93,(k+49)%8?M.concrete:trim);
      }
    }
    for(let i=-4;i<=4;i++)groundMark(i*.9,z+2,.46,2.2,0xffedc4,snow?.39:.78,.076);
    for(const s of [-1,1])groundMark(0,z+3.68*s,8.14,.15,0xffebc0,.75,.077);
    if(desert||port){
      const trees=desert?[[6.45,40],[-6.8,28],[7.9,20],[-25,14],[18,-9],[-18,33],[32,-17],[-13,-36]]
        :[[7.8,39],[-7,32],[9,-36],[-9,-9],[26,4],[-37,18],[-20,3],[35,34]];
      for(const [x,z] of trees){
        if(W.colliders.some(b=>x>b.minX-1.1&&x<b.maxX+1.1&&z>b.minZ-1.1&&z<b.maxZ+1.1))continue;
        if(W.ramps.some(b=>x>b.minX-1&&x<b.maxX+1&&z>b.minZ-1&&z<b.maxZ+1))continue;
        pine(x,z,.91+Math.abs(Math.sin(x+z))*.38,{palm:true});
      }
    }
  };
}
