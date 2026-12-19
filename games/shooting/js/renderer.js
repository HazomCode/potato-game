import {groundShade,shadePixels} from "./shade.js?v=patrol-20261219";
import {planOf,drawPlan} from "./plan.js?v=patrol-20261219";
// World rendering, lighting, effects pools, animation and HUD canvases.
import {THREE, clamp, lerp, damp, rand, pick, TAU, mulberry} from "./assets.js?v=patrol-20261219";
import {reachWeapon} from "./equipment.js?v=patrol-20261219";
import {Snd} from "./audio.js?v=patrol-20261219";

export function createRenderer(C, A, $, quality, text) {
  const {W, M, TEX, cached, flat, glowSprite, layouts, models, finalizeWindows, release}=A;
  const _va=new THREE.Vector3(), _up=new THREE.Vector3(0,1,0);
  /* ============================ RENDERER / SCENE ============================ */
  const canvas=document.createElement("canvas");
  const context=canvas.getContext("webgl2",{antialias:quality==="high",powerPreference:"high-performance"});
  const renderer=context ? new THREE.WebGLRenderer({canvas,context}) : canvasRenderer(W,M,quality);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  $("stage").appendChild(renderer.domElement);

  const SOFT_GL = renderer.cpu||(()=>{ try{
    const gl=renderer.getContext(), ext=gl.getExtension("WEBGL_debug_renderer_info");
    const name=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):"";
    return /swiftshader|software|llvmpipe|basic render/i.test(name);
  }catch(e){ return false; } })();
  if(SOFT_GL) renderer.setPixelRatio(.58);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, .06, 900);
  camera.rotation.order = "YXZ";
  // Keep the real camera as the weapon parent so muzzle and ejection world
  // coordinates remain valid for ballistics. Only its depth buffer is separate.
  const viewScene=new THREE.Scene();
  viewScene.add(camera,new THREE.HemisphereLight(0xfff6ea,0x9ba9b8,1.35));
  const key=new THREE.DirectionalLight(0xffefd8,1.5);
  key.position.set(2,4,-2);viewScene.add(key);
  if(quality==="high" && !SOFT_GL && THREE.RoomEnvironment && THREE.PMREMGenerator){
    const pm = new THREE.PMREMGenerator(renderer);
    const room=new THREE.RoomEnvironment();
    scene.environment=pm.fromScene(room,.04).texture;
    room.dispose();pm.dispose();
    viewScene.environment=scene.environment;viewScene.environmentIntensity=.46;
    if("environmentIntensity" in scene) scene.environmentIntensity = .32;
  }
  const hemi = new THREE.HemisphereLight(0xbfd4e6, 0x6b5a42, .55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SOFT_GL?768:2048,SOFT_GL?768:2048);
  Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:1,far:220});
  sun.shadow.bias = -0.00035; sun.shadow.normalBias = .025;
  scene.add(sun); scene.add(sun.target);
  const sunDir = new THREE.Vector3(.5,.8,.35).normalize();

  /* Gradient sky dome with a sun/moon disc and haze band, driven per map. */
  const skyUni = {
    top:{value:new THREE.Color(0x2e5a86)}, mid:{value:new THREE.Color(0x8fb4cc)},
    low:{value:new THREE.Color(0xd9c39a)}, sunDir:{value:sunDir.clone()},
    sunCol:{value:new THREE.Color(0xfff2d8)}, sunPow:{value:340}, haze:{value:.55}
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(760,32,18), new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false, fog:false, uniforms:skyUni,
    vertexShader:"varying vec3 vD; void main(){ vD=normalize(position);"+
      " vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }",
    fragmentShader:[
      "varying vec3 vD; uniform vec3 top,mid,low,sunDir,sunCol; uniform float sunPow,haze;",
      "void main(){ float h=vD.y;",
      " vec3 c = h>0.12 ? mix(mid,top,pow(smoothstep(0.12,0.72,h),0.8))",
      "                 : mix(low,mid,smoothstep(-0.06,0.12,h));",
      " float s=max(dot(normalize(vD),normalize(sunDir)),0.0);",
      " c += sunCol*(pow(s,sunPow)*2.6 + pow(s,24.0)*0.34*haze + pow(s,4.0)*0.12*haze);",
      " c = mix(c, low, smoothstep(0.16,-0.02,h)*haze*0.55);",
      " gl_FragColor=vec4(c,1.0);",
      "#include <tonemapping_fragment>",
      "#include <colorspace_fragment>",
      "}"
    ].join("\n")
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);


  function applyQuality(level){
    quality=level; renderer.setQuality?.(level);
    const preset=C.graphics[level];
    renderer.setPixelRatio(Math.min(devicePixelRatio,preset.dpr,SOFT_GL?.58:2));
    const size=preset.shadow;
    if(W.shade?.material)W.shade.material.opacity=(size&&!SOFT_GL) ? .12 : .4;
    renderer.shadowMap.enabled=!!size&&!SOFT_GL;
    if(size&&sun.shadow.mapSize.x!==size){
      sun.shadow.mapSize.set(size,size);
      if(sun.shadow.map){sun.shadow.map.dispose(); sun.shadow.map=null;}
    }
    let count=0;
    W.group?.traverse(o=>{if(o.isPointLight) o.visible=++count<=preset.lamps;});
    resize();
  }

  function resize(){
    const {clientWidth:w,clientHeight:h}=$("stage");
    camera.aspect=w/Math.max(h,1);
    camera.updateProjectionMatrix();
    renderer.setSize(Math.max(1,w),Math.max(1,h),false);
  }
  new ResizeObserver(resize).observe($("stage"));
  applyQuality(quality);

  // Merge static, opaque geometry per material and region. Retain original
  // world matrices for ray hits, including meshes hidden by batching.
  function batchWorld(){
    const dynamic=new Set([...W.barrels,...W.pickups].map(o=>o.group)), groups=new Map();
    W.group.updateMatrixWorld(true);
    function visit(o){
      if(dynamic.has(o)||o.userData.moving||o.userData.noBatch) return;
      if(o.isMesh&&!o.isInstancedMesh&&o.material.visible&&!o.material.transparent&&o!==W.groundMesh){
        const m=o.matrixWorld.elements;
        const key=[o.material.id, o.castShadow, !!o.geometry.index, Math.floor(m[12]/32), Math.floor(m[14]/32),Object.keys(o.geometry.attributes)].join(":");
        if(!groups.has(key)) groups.set(key,[]);
        groups.get(key).push(o);
      }
      for(const child of o.children) visit(child);
    }
    visit(W.group);
    for(const group of groups.values()){
      if(group.length<3) continue;
      const copies=group.map(o=>o.geometry.clone().applyMatrix4(o.matrixWorld));
      const merged=THREE.BufferGeometryUtils.mergeGeometries(copies,false);
      copies.forEach(g=>g.dispose());
      if(!merged) continue;
      const batch=new THREE.Mesh(merged,group[0].material);
      batch.castShadow=group[0].castShadow; batch.receiveShadow=true;
      W.group.add(batch);
      for(const o of group) o.visible=false;
    }
  }

  function clearMap(){
    if(W.group){
      const images=new Set();
      W.group.traverse(o=>{
        if(!o.userData.noBatch||!o.isMesh)return;
        for(const t of Object.values(o.material))if(t?.isTexture&&t.image?.close)images.add(t.image);
      });
      release(W.group);
      for(const image of images)image.close();
    }
    W.shade=null;W.plan=null;W.rooms=[];W.roads=[];
    W.radarEdges=null;W.selectSpawn=null;W.terrain=null;W.groundMesh=null;W.def=null;scene.fog=null;
    W.group=null; W.colliders=[]; W.ramps=[]; W.occluders=[]; W.barrels=[]; W.pickups=[];
    W.waypoints=[]; W.patrolPoints=[]; W.covers=[]; W.animated=[]; W.windowXf={lit:[],dark:[]};
    W.colliderGrid=null; W.glbStats=null; W.particles=null;
  }
  function buildMap(def){
    clearMap();
    W.group=new THREE.Group(); scene.add(W.group);
    W.bounds=def.bounds||C.simulation.bounds;
    W.mapQuality=quality;
    W.def={...def,spawn:[...def.spawn]};
    document.documentElement.style.setProperty("--accent",def.accent);
    document.documentElement.style.setProperty("--accent-dim",def.accent+"59");
    scene.fog=new THREE.FogExp2(def.fog[0],def.fog[1]);
    hemi.color.set(def.hemi[0]); hemi.groundColor.set(def.hemi[1]); hemi.intensity=def.hemi[2];
    sun.color.set(def.sun[0]); sun.intensity=def.sun[1];
    sunDir.set(...def.sun[2]).normalize();
    sun.position.copy(sunDir).multiplyScalar(110);sun.target.position.set(0,0,0);
    skyUni.top.value.set(def.sky.top); skyUni.mid.value.set(def.sky.mid);
    skyUni.low.value.set(def.sky.low); skyUni.sunCol.value.set(def.sky.sun);
    skyUni.sunDir.value.copy(sunDir); skyUni.sunPow.value=def.sky.pow; skyUni.haze.value=def.sky.haze;
    renderer.toneMappingExposure=def.exposure;
    // Keep a safety floor just below authored surfaces to avoid depth fighting.
    const gmat=M[def.ground];
    const groundSize=def.groundSize||(def.id==="harbor"?115:760);
    const ground=flat(0,0,groundSize,groundSize,gmat,{y:def.glb?-.025:0});
    ground.name="ground"; W.groundMesh=ground;
    layouts[def.id]();
    W.shade=groundShade(THREE,W,renderer.shadowMap.enabled,renderer.cpu);
    W.plan=planOf(W);radarT=0;
    A.buildColliderIndex?.();
    const shadowExtent=def.glb?38:Math.min(78,Math.max(50,W.bounds+8));
    Object.assign(sun.shadow.camera,{left:-shadowExtent,right:shadowExtent,top:shadowExtent,bottom:-shadowExtent,near:1,far:260});
    sun.shadow.camera.updateProjectionMatrix();
    if(renderer.cpu) W.group.updateMatrixWorld(true); else batchWorld();
    applyQuality(quality);
    finalizeWindows();
    // drifting dust / ash / snow, wrapped around the camera
    const P=def.particles, pos=new Float32Array(P.n*3), seed=new Float32Array(P.n);
    for(let i=0;i<P.n;i++){
      pos[i*3]=rand(-W.bounds,W.bounds); pos[i*3+1]=rand(0,26); pos[i*3+2]=rand(-W.bounds,W.bounds); seed[i]=rand(0,TAU);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
    const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:P.color,size:P.size,
      map:TEX.softDot,transparent:true,opacity:P.op,depthWrite:false}));
    pts.frustumCulled=false; W.group.add(pts);
    W.particles={pts,pos,seed,def:P};
    Snd.wind(def.wind);
  }

  function updateAmbient(dt,t){
    const A=W.particles; if(!A) return;
    const {pos,seed,def:P}=A, cx=camera.position.x, cz=camera.position.z;
    for(let i=0;i<seed.length;i++){
      const j=i*3;
      pos[j+1]-=P.fall*dt*(.7+Math.sin(seed[i])*.3);
      pos[j]+=(P.drift+Math.sin(t*.7+seed[i])*1.2)*dt;
      pos[j+2]+=Math.cos(t*.5+seed[i])*.8*dt;
      if(pos[j+1]<0) pos[j+1]+=26;
      if(pos[j]-cx>W.bounds) pos[j]-=W.bounds*2; else if(pos[j]-cx<-W.bounds) pos[j]+=W.bounds*2;
      if(pos[j+2]-cz>W.bounds) pos[j+2]-=W.bounds*2; else if(pos[j+2]-cz<-W.bounds) pos[j+2]+=W.bounds*2;
    }
    A.pts.geometry.attributes.position.needsUpdate=true;
    for(const fn of W.animated) fn(dt,t);
    for(const p of W.pickups){
      if(!p.ready) continue;
      p.badge.position.y=.95+Math.sin(t*2.2+p.phase)*.09;
      p.badge.rotation.y=Math.atan2(camera.position.x-p.pos.x,camera.position.z-p.pos.z);
      p.glow.material.opacity=.26+Math.sin(t*2.2+p.phase)*.1;
    }
  }
  /* ============================== EFFECTS (pooled) ============================== */
  /* Particles, tracers, shell casings,
     bullet decals and flash lights all come from fixed pools. */
  function makeParticles(n, additive){
    const pos=new Float32Array(n*3), col=new Float32Array(n*3),
          size=new Float32Array(n), alpha=new Float32Array(n);
    for(let i=0;i<n;i++) pos[i*3+1]=-60;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
    geo.setAttribute("aColor",new THREE.BufferAttribute(col,3));
    geo.setAttribute("aSize",new THREE.BufferAttribute(size,1));
    geo.setAttribute("aAlpha",new THREE.BufferAttribute(alpha,1));
    const mat=new THREE.ShaderMaterial({
      transparent:true, depthWrite:false,
      blending: additive?THREE.AdditiveBlending:THREE.NormalBlending,
      uniforms:{ map:{value:TEX.softDot}, uScale:{value:800} },
      vertexShader:[
        "attribute vec3 aColor; attribute float aSize; attribute float aAlpha;",
        "varying vec3 vC; varying float vA; uniform float uScale;",
        "void main(){ vC=aColor; vA=aAlpha;",
        " vec4 mv=modelViewMatrix*vec4(position,1.0);",
        " gl_PointSize=aSize*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }"
      ].join("\n"),
      fragmentShader:[
        "uniform sampler2D map; varying vec3 vC; varying float vA;",
        "void main(){ vec4 t=texture2D(map,gl_PointCoord);",
        " gl_FragColor=vec4(vC,t.a*vA); if(gl_FragColor.a<0.004) discard;",
        "#include <colorspace_fragment>",
        "}"
      ].join("\n")
    });
    const points=new THREE.Points(geo,mat);
    points.frustumCulled=false; points.renderOrder=8; scene.add(points);
    return { n, idx:0, pos, col, size, alpha, geo, mat,
      vel:new Float32Array(n*3), life:new Float32Array(n), max:new Float32Array(n),
      grav:new Float32Array(n), drag:new Float32Array(n), size0:new Float32Array(n),
      grow:new Float32Array(n), alpha0:new Float32Array(n) };
  }
  const sparks = makeParticles(560,true);
  const dustP  = makeParticles(620,false);
  const _col = new THREE.Color();
  function spawnP(S,x,y,z,vx,vy,vz,life,size,color,o={}){
    const i=S.idx; S.idx=(S.idx+1)%S.n;
    S.pos.set([x,y,z],i*3); S.vel.set([vx,vy,vz],i*3);
    _col.set(color); S.col.set([_col.r,_col.g,_col.b],i*3);
    S.life[i]=S.max[i]=life; S.size0[i]=size; S.size[i]=size;
    S.grav[i]=o.grav===undefined?9:o.grav; S.drag[i]=o.drag||0;
    S.grow[i]=o.grow||0; S.alpha0[i]=o.alpha===undefined?1:o.alpha; S.alpha[i]=S.alpha0[i];
  }

  function updateParticles(S,dt){
    S.mat.uniforms.uScale.value = renderer.domElement.height*.72;
    for(let i=0;i<S.n;i++){
      if(S.life[i]<=0) continue;
      S.life[i]-=dt;
      const j=i*3;
      if(S.life[i]<=0){ S.pos[j+1]=-60; S.alpha[i]=0; continue; }
      S.vel[j+1]-=S.grav[i]*dt;
      if(S.drag[i]){ const k=Math.exp(-S.drag[i]*dt);
        S.vel[j]*=k; S.vel[j+1]*=k; S.vel[j+2]*=k; }
      S.pos[j]+=S.vel[j]*dt; S.pos[j+1]+=S.vel[j+1]*dt; S.pos[j+2]+=S.vel[j+2]*dt;
      if(S.pos[j+1]<.02 && S.grav[i]>2){ S.pos[j+1]=.02; S.vel[j+1]*=-.38; S.vel[j]*=.7; S.vel[j+2]*=.7; }
      const t=S.life[i]/S.max[i];
      S.alpha[i]=S.alpha0[i]*Math.min(1,t*2.6);
      S.size[i]=S.size0[i]*(1+S.grow[i]*(1-t));
    }
    S.geo.attributes.position.needsUpdate=true;
    S.geo.attributes.aColor.needsUpdate=true;
    S.geo.attributes.aSize.needsUpdate=true;
    S.geo.attributes.aAlpha.needsUpdate=true;
  }

  function burst(S,p,normal,n,speed,life,size,colors,o={}){
    for(let i=0;i<n;i++){
      const spread=o.spread===undefined?.85:o.spread;
      let vx=(normal?normal.x:0)+rand(-spread,spread),
          vy=(normal?normal.y:0)+rand(-spread,spread)+.25,
          vz=(normal?normal.z:0)+rand(-spread,spread);
      const l=Math.hypot(vx,vy,vz)||1, s=speed*rand(.3,1.15);
      spawnP(S,p.x,p.y,p.z,vx/l*s,vy/l*s,vz/l*s,life*rand(.5,1.2),size*rand(.6,1.5),
        pick(colors),o);
    }
  }
  const DUST_TONE = { town:[0xbda080,0xedc696,0xb29278], dustline:[0xc7a878,0xa8895c,0xe0c491], sector9:[0x6a6e72,0x4c5054,0x8a8578],
                      harbor:[0x74888d,0xe9ab72,0xafa59a],frostbite:[0xd6e4f2,0xaec2d6,0x8fa4ba],
                      arsenal:[0xb8a88e,0x8a7a62,0xd8c49c],cabin:[0x8a9a72,0x667552,0xb4c496],
                      hospital:[0xa8a29a,0x7d766e,0xc8beb2] };
  function impactFX(p,normal,kind){
    const tones=DUST_TONE[W.def.id]||DUST_TONE.sector9;
    if(kind==="metal"){
      burst(sparks,p,normal,13,7.5,.42,.05,[0xffd9a0,0xffab4e,0xfff2d8],{grav:13,drag:1.2});
      burst(dustP,p,normal,4,1.6,.5,.16,[0x3c4044,0x5a5e60],{grav:.4,drag:2.4,grow:2,alpha:.5});
    } else if(kind==="flesh"){
      burst(dustP,p,normal,15,3.4,.55,.09,[0x7d1610,0x9c2118,0x5c0f0c],{grav:8,drag:1.4,alpha:.95});
      burst(dustP,p,normal,5,1.2,.7,.2,[0x6e1410],{grav:.6,drag:2.6,grow:1.6,alpha:.42});
    } else if(kind==="wood"){
      burst(dustP,p,normal,11,4.2,.7,.07,[0xa8845a,0x7d5f3d,0xc7a878],{grav:11,drag:.8});
      burst(dustP,p,normal,4,1.2,.6,.18,tones,{grav:.3,drag:2.4,grow:2,alpha:.45});
    } else {
      burst(dustP,p,normal,12,3.6,.8,.1,tones,{grav:7,drag:1.1,alpha:.95});
      burst(dustP,p,normal,6,1.1,1.0,.24,tones,{grav:.15,drag:2.2,grow:2.6,alpha:.4});
      burst(sparks,p,normal,3,5,.3,.04,[0xffcf90],{grav:12});
    }
  }

  /* tracers */
  const tracerPool=[];
  for(let i=0;i<40;i++){
    const m=new THREE.Mesh(cached("tracer",()=>new THREE.CylinderGeometry(1,1,1,6,1,true)),
      new THREE.MeshBasicMaterial({color:0xffc070,transparent:true,opacity:0,
        blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
    m.visible=false; m.renderOrder=9; m.frustumCulled=false; scene.add(m);
    tracerPool.push({mesh:m,life:0,max:1});
  }
  let tracerIdx=0;
  const _td=new THREE.Vector3();
  function spawnTracer(a,b,color=0xffc070,radius=.009,life=.085){
    const T=tracerPool[tracerIdx]; tracerIdx=(tracerIdx+1)%tracerPool.length;
    _td.subVectors(b,a); const len=_td.length(); if(len<.2) return;
    T.mesh.position.copy(a).add(b).multiplyScalar(.5);
    T.mesh.quaternion.setFromUnitVectors(_up,_td.normalize());
    T.mesh.scale.set(radius,len,radius);
    T.mesh.material.color.set(color);
    T.mesh.visible=true; T.life=T.max=life;
  }
  /* shell casings */
  const shellPool=[];
  for(let i=0;i<26;i++){
    const g=new THREE.Group();
    const body=new THREE.Mesh(cached("shell",()=>new THREE.CylinderGeometry(.0062,.0072,.044,8)),M.brass);
    const rim=new THREE.Mesh(cached("rim",()=>new THREE.CylinderGeometry(.008,.008,.006,8)),M.brass);
    rim.position.y=-.024; g.add(body,rim); g.visible=false; scene.add(g);
    shellPool.push({mesh:g,vel:new THREE.Vector3(),spin:new THREE.Vector3(),life:0,bounced:false});
  }
  let shellIdx=0;
  function ejectShell(pos,right,up,forward,big){
    const S=shellPool[shellIdx]; shellIdx=(shellIdx+1)%shellPool.length;
    S.mesh.position.copy(pos);
    S.mesh.scale.setScalar(big?1.55:1);
    S.vel.copy(right).multiplyScalar(rand(1.5,2.3))
      .addScaledVector(up,rand(1.6,2.4)).addScaledVector(forward,rand(-.5,.1));
    S.spin.set(rand(-22,22),rand(-22,22),rand(-22,22));
    S.life=1.5; S.bounced=false; S.mesh.visible=true;
  }
  /* bullet-hole decals */
  const decalPool=[];
  for(let i=0;i<70;i++){
    const m=new THREE.Mesh(cached("decal",()=>new THREE.PlaneGeometry(1,1)),
      new THREE.MeshBasicMaterial({map:TEX.scorch,transparent:true,opacity:.9,
        depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
    m.visible=false; m.renderOrder=2; scene.add(m); decalPool.push(m);
  }
  let decalIdx=0;
  function spawnDecal(p,normal,size=.2){
    const m=decalPool[decalIdx]; decalIdx=(decalIdx+1)%decalPool.length;
    m.position.copy(p).addScaledVector(normal,.018);
    m.lookAt(_va.copy(p).add(normal));
    m.rotateZ(rand(0,TAU));
    m.scale.setScalar(size*rand(.8,1.3));
    m.visible=true;
  }
  /* dynamic flash lights + shockwave glows */
  const flashLights=[0,1,2].map(()=>{
    const l=new THREE.PointLight(0xffc07a,0,22,1.8); scene.add(l); return l;
  });
  let flashIdx=0;
  function flashLight(p,color,intensity,distance=22){
    const l=flashLights[flashIdx]; flashIdx=(flashIdx+1)%flashLights.length;
    l.position.copy(p); l.color.set(color); l.intensity=intensity; l.distance=distance;
    return l;
  }
  const glowPool=[];
  for(let i=0;i<8;i++){
    const s=glowSprite(scene,0,-60,0,1,0xffc07a,0);
    glowPool.push({sprite:s,life:0,max:1,from:1,to:4,alpha:1});
  }
  let glowIdx=0;
  function spawnGlow(p,color,from,to,life,alpha=.9){
    const G=glowPool[glowIdx]; glowIdx=(glowIdx+1)%glowPool.length;
    G.sprite.position.copy(p); G.sprite.material.color.set(color);
    G.life=G.max=life; G.from=from; G.to=to; G.alpha=alpha;
    G.sprite.scale.setScalar(from);
  }

  function updateFX(dt,groundHeightAt){
    updateParticles(sparks,dt); updateParticles(dustP,dt);
    for(const T of tracerPool){
      if(T.life<=0) continue; T.life-=dt;
      T.mesh.material.opacity=Math.max(0,T.life/T.max)*.92;
      if(T.life<=0) T.mesh.visible=false;
    }
    for(const S of shellPool){
      if(S.life<=0) continue; S.life-=dt;
      if(S.life<=0){ S.mesh.visible=false; continue; }
      S.vel.y-=12.5*dt;
      S.mesh.position.addScaledVector(S.vel,dt);
      S.mesh.rotation.x+=S.spin.x*dt; S.mesh.rotation.y+=S.spin.y*dt; S.mesh.rotation.z+=S.spin.z*dt;
      const floor=groundHeightAt(S.mesh.position.x,S.mesh.position.z,S.mesh.position.y)+.02;
      if(S.mesh.position.y<floor && S.vel.y<0){
        S.mesh.position.y=floor; S.vel.y*=-.34; S.vel.x*=.55; S.vel.z*=.55;
        S.spin.multiplyScalar(.4);
        if(!S.bounced && Snd.ctx){ S.bounced=true; Snd.click(Snd.ctx.currentTime,3400,.1); }
      }
    }
    for(const l of flashLights) l.intensity*=Math.exp(-26*dt);
    for(const G of glowPool){
      if(G.life<=0) continue; G.life-=dt;
      const t=1-Math.max(0,G.life)/G.max;
      G.sprite.scale.setScalar(lerp(G.from,G.to,1-Math.pow(1-t,2.4)));
      G.sprite.material.opacity=G.alpha*(1-t)*(1-t);
      if(G.life<=0) G.sprite.position.y=-60;
    }
  }

  const rig=new THREE.Group(), kick=new THREE.Group();
  rig.add(kick); camera.add(rig);
  const viewFill=new THREE.PointLight(0xdfe8f0,1.6,3.2,1.6);
  viewFill.position.set(-.4,.35,.1); camera.add(viewFill);

  const WEAPONS=C.weapons.map(w=>({...w, build:models[w.id]}));
  WEAPONS.forEach(w=>{
    w.group=w.build?w.build():new THREE.Group(); w.group.visible=false; kick.add(w.group);
    w.muzzle=new THREE.Object3D(); w.muzzle.position.set(0,w.muzzleY||0,w.muzzleZ);
    w.group.add(w.muzzle);
    w.eject=new THREE.Object3D(); w.eject.position.set(.05,.02,.06); w.group.add(w.eject);
    w.flash=new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.flash,transparent:true,
      depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));
    w.flash.position.copy(w.muzzle.position); w.flash.visible=false; w.flash.renderOrder=10;
    w.group.add(w.flash);
    w.mag=w.magSize; w.ammo=w.reserve;
  });

  function animateSoldier(e,dt,t,wantAim,wantCrouch){
    const m=e.model;
    if(e.dead){
      e.deathT+=dt;
      const fall=clamp(e.deathT/.62,0,1);
      const ease=1-Math.pow(1-fall,2.2);
      m.body.rotation.x=-ease*Math.PI/2*e.deathDir;
      m.body.rotation.z=e.deathRoll*ease;
      m.body.position.y=Math.sin(fall*Math.PI)*.1-ease*.02;
      m.torso.rotation.x=ease*.25;
      m.arms[0].sh.rotation.x=lerp(m.arms[0].sh.rotation.x,-2.4,dt*5);
      m.arms[1].sh.rotation.x=lerp(m.arms[1].sh.rotation.x,.7,dt*5);
      m.legs[0].hip.rotation.x=lerp(m.legs[0].hip.rotation.x,.22,dt*5);
      m.legs[1].hip.rotation.x=lerp(m.legs[1].hip.rotation.x,-.14,dt*5);
      m.gun.position.y=lerp(m.gun.position.y,m.staticElite?.22:-.6,dt*3.4);
      m.gun.rotation.x=lerp(m.gun.rotation.x,1.2,dt*3.4);
      if(e.deathT>3.4){
        const o=clamp(1-(e.deathT-3.4)/1.1,0,1);
        m.mats.forEach(mt=>{ mt.transparent=true; mt.opacity=o; });
        m.body.position.y-=(1-o)*.35;
      }
      return;
    }
    m.mats.forEach(mt=>{ if(mt.emissive&&mt!==m.mats[9]) mt.emissive.setRGB(e.flashT*.55,e.flashT*.1,e.flashT*.07); });
    /* ---- animation: gait, aim blend, crouch, stagger ---- */
    e.aim=damp(e.aim,wantAim,6,dt);
    e.crouch=damp(e.crouch,wantCrouch,7,dt);
    // Advance the stride by ground contact distance, including strafing and stairs.
    const prev=e.footOrigin??=e.pos.clone();
    const dx=e.pos.x-prev.x,dz=e.pos.z-prev.z,dy=e.pos.y-prev.y;
    const travel=Math.min(Math.hypot(dx,dz),dt*9);
    prev.copy(e.pos);
    const sp=e.gaitSpeed=damp(e.gaitSpeed||0,dt?travel/dt:0,14,dt);
    const gait=clamp(sp/3.8,0,1.16);
    const side=(dx*Math.cos(e.yaw)-dz*Math.sin(e.yaw))/Math.max(.0001,travel);
    e.strafe=damp(e.strafe||0,clamp(side,-1,1),14,dt);
    e.climb=damp(e.climb||0,dt?clamp(Math.abs(dy)/dt,0,1):0,10,dt);
    const forward=dx*Math.sin(e.yaw)+dz*Math.cos(e.yaw);
    e.phase+=travel*3.65*(forward< -travel*.45?-1:1);
    const s=Math.sin(e.phase), c=Math.cos(e.phase);
    m.root.rotation.y=e.yaw;
    m.body.position.y=Math.abs(c)*.055*gait-e.crouch*.34;
    m.body.rotation.x=clamp(sp*.045,0,.2)+e.crouch*.22-e.stagger*.3;
    m.body.rotation.z=s*.035*gait+e.stagger*.14;
    m.legs[0].hip.rotation.x=s*.68*gait*(1-.62*Math.abs(e.strafe))-e.crouch*.9-Math.max(0,-c)*e.climb*.35;
    m.legs[1].hip.rotation.x=-s*.68*gait*(1-.62*Math.abs(e.strafe))-e.crouch*.55-Math.max(0,c)*e.climb*.35;
    m.legs[0].shin.rotation.x=Math.max(0,-c)*(.84*gait+.48*e.climb)+e.crouch*1.5;
    m.legs[1].shin.rotation.x=Math.max(0,c)*(.84*gait+.48*e.climb)+e.crouch*1.1;
    m.legs[0].hip.rotation.z=-.075+s*.47*e.strafe*gait;
    m.legs[1].hip.rotation.z=.075-s*.47*e.strafe*gait;
    const A=e.aim;
    const incline=e.lastKnown?Math.atan2(e.pos.y-e.lastKnown.y,Math.max(1,Math.hypot(e.pos.x-e.lastKnown.x,e.pos.z-e.lastKnown.z))):0;
    e.elevation=damp(e.elevation||0,clamp(incline,-.56,.56)*A,10,dt);
    m.torso.rotation.y=lerp(s*.07*gait,-.16,A);
    m.torso.rotation.x=lerp(0,.1,A)+e.stagger*.35+e.elevation-m.body.rotation.x*A;
    m.headG.rotation.y=lerp(Math.sin(t*.6+e.phase*.2)*.24,.14,A);
    m.headG.rotation.x=lerp(0,.08,A)-e.stagger*.4;
    if(m.staticElite){
      // Static GLB: sell weight with whole-body gait, lean, aim sway and recoil.
      // The static mesh has no knee joints. Compress around the soles
      // instead of translating its feet below the floor when crouched.
      m.body.scale.y=1-e.crouch*.18;
      m.body.position.y=0;
      m.body.rotation.y=lerp(s*.045*gait,-.08,A);
      m.body.rotation.x=A*.035-e.stagger*.08;
      m.torso.rotation.y=lerp(s*.05*gait,-.12,A);
      m.headG.rotation.y=lerp(Math.sin(t*.55+e.phase*.2)*.18,.08,A);
      m.gun.rotation.x=lerp(.34,-.04,A)+e.stagger*.28+e.elevation;
      m.gun.rotation.y=.08*A;
      m.gun.position.y=lerp(1.22,1.32,A);
      m.gun.position.z=lerp(.34,.4,A)-(e.muzzleT>0?.045:0);
      return;
    }
    if(m.articulated){
      m.gun.rotation.x=lerp(.48,-.1,A)+e.stagger*.24;
      m.gun.rotation.y=.16*A;
      m.gun.position.y=lerp(.21,.403,A);
      m.gun.position.z=lerp(.389,.352,A)-(e.muzzleT>0?.028:0);
      reachWeapon(m);
      return;
    }
    // firing arm stays on the grip; support arm reaches the handguard
    m.arms[1].sh.rotation.x=lerp(-.35+s*.2*gait,-1.08,A);
    m.arms[1].sh.rotation.z=lerp(.14,.3,A);
    m.arms[1].el.rotation.x=lerp(-.7,-.42,A);
    m.arms[0].sh.rotation.x=lerp(-.3-s*.2*gait,-1.34,A);
    m.arms[0].sh.rotation.z=lerp(-.14,-.52,A);
    m.arms[0].el.rotation.x=lerp(-.85,-.18,A);
    m.gun.rotation.x=lerp(.62,0,A)+e.stagger*.3;
    m.gun.position.y=lerp(.16,.31,A);
    m.gun.position.z=lerp(.2,.13,A);
    if(e.muzzleT>0) m.gun.position.z-=.035;
  }

  function poseWeapon(P,dt,t,spread){
    const cur=WEAPONS[P.weapon];
    /* ---- viewmodel pose ---- */
    P.kickZ=damp(P.kickZ,0,13,dt); P.kickR=damp(P.kickR,0,11,dt);
    const portrait=camera.aspect<.9;
    const hip={x:portrait?.105:.235, y:portrait?-.215:-.238, z:portrait?-.57:-.56};
    if(cur.model){
      hip.x=portrait?.087:cur.throwable?.153:.194;
      hip.y=cur.throwable?-.146:(cur.id==="tt"||cur.id==="pistol")?-.152:-.186;
      hip.z=cur.throwable?-.36:(cur.id==="tt"||cur.id==="pistol")?-.412:-.476;
      if(cur.hip&&!portrait){ hip.x=cur.hip[0];hip.y=cur.hip[1];hip.z=cur.hip[2]; }
      const progress=P.reloadTimer>0?1-P.reloadTimer/P.reloadTotal:0;
      const slide=Math.max(0,1-(t-P.lastShot)/.13);
      cur.group.userData.pose?.(Math.sin(Math.PI*clamp((progress-.12)/.65,0,1)),slide);
    }
    const adsZ=cur.adsZ||.35;
    const a=P.ads*P.ads*(3-2*P.ads);
    let px=lerp(hip.x,0,a), py=lerp(hip.y,-cur.sightY,a), pz=lerp(hip.z,-adsZ,a);
    let rx=0, ry=lerp(.035,0,a), rz=0;
    const bobA=P.bobAmp*(1-a);
    px+=Math.sin(P.bobPhase)*.013*bobA;
    py+=Math.abs(Math.cos(P.bobPhase))*.011*bobA+Math.sin(t*1.6)*.0016*(1-a);
    rz+=Math.sin(P.bobPhase)*.012*bobA;
    P.swayX=damp(P.swayX,0,7,dt); P.swayY=damp(P.swayY,0,7,dt);
    px+=P.swayX*(1-a); py+=P.swayY*(1-a);
    ry+=P.swayX*1.4*(1-a); rx+=-P.swayY*1.2*(1-a);
    if(cur.melee&&P.meleeT>0){
      const swing=1-P.meleeT/.42, arc=Math.sin(clamp(swing,0,1)*Math.PI);
      px+=.16*arc;py+=.08*arc-0.05*swing;pz-=.18*arc;
      rx-=.85*arc;ry-=.95*arc;rz-=.75*arc;
    }
    if(cur.throwable&&P.toss>0){
      const swing=P.toss/.52;
      py-=.31*swing;px+=.06*swing;rx-=.63*swing;
    }
    if(P.sprinting){                                    // low-ready sprint carry
      const s=clamp(P.bobAmp,0,1);
      px=lerp(px,.13,s*.8); py=lerp(py,-.3,s*.8);
      ry+=.52*s; rx+=.3*s; rz-=.18*s;
    }
    if(P.reloadTimer>0){                                // mag out, mag in, charge
      const p=1-P.reloadTimer/P.reloadTotal;
      const dip=Math.sin(clamp(p,0,1)*Math.PI);
      py-=.07*dip; rx+=.42*dip; rz+=.3*dip; ry-=.22*dip;
      if(p>.82) rx-=Math.sin((p-.82)/.18*Math.PI)*.14;
    }
    if(P.switchTimer>0){
      const p=1-Math.abs(P.switchTimer-C.combat.switchTime/2)/(C.combat.switchTime/2);
      py-=.34*p; rx+=.7*p;
    }
    if(!P.grounded){ py-=.02; rx+=clamp(-P.vy*.012,-.1,.16); }
    py-=P.landDip*.55; rx+=P.landDip*.7;
    rig.position.set(px,py,pz+P.kickZ);
    rig.rotation.set(rx+P.kickR,ry,rz);
    kick.position.z=P.kickZ*.4;

    // scope overlay swallows the viewmodel at full magnification
    const scoped=!!cur.scope&&P.ads>.72&&P.reloadTimer<=0&&P.switchTimer<=0;
    cur.group.visible=!scoped&&(!cur.throwable||(cur.mag>0&&P.toss<.33));
    const scope=$("scope");
    scope.classList.toggle("hidden",!scoped);
    if(scoped){
      scope.style.opacity=clamp((P.ads-.72)/.2,0,1);
      const button=$("zoomLevel"),label=cur.zoom[P.zoomIndex]+"×";
      if(button.textContent!==label)button.textContent=label;
    }
    $("cross").style.opacity=scoped?0:1;
    $("cross").classList.toggle("sighted",P.ads>.82);
    const gap=6+spread*900*(portrait?.7:1);
    $("cross").style.setProperty("--gap",clamp(gap,5,46)+"px");
    $("reloadTag").style.opacity=P.reloadTimer>0?.95:0;
  }

  function resetFX(){
    decalPool.forEach(m=>m.visible=false);
    for(const pool of [tracerPool,shellPool]) for(const item of pool){item.life=0; item.mesh.visible=false;}
    for(const s of [dustP,sparks]){s.life.fill(0);s.alpha.fill(0);}
    for(const g of glowPool){g.life=0; g.sprite.material.opacity=0;}
    flashLights.forEach(l=>l.intensity=0);
  }

  function draw(game,dt){
    const {P,G,enemies,groundHeightAt}=game;
    updateAmbient(dt,G.time);
    updateFX(dt,groundHeightAt);
    camera.updateMatrixWorld(true);
    renderer.render(scene,camera);
    if(!renderer.cpu&&rig.visible){
      const auto=renderer.autoClear;
      renderer.autoClear=false;
      try{
        renderer.clearDepth();
        renderer.render(viewScene,camera);
      }finally{renderer.autoClear=auto;}
    }
    drawCompass(P,G,enemies);
    drawWounds(enemies,game.allies);
    radarT-=dt;
    if(radarT<=0){ radarT=C.hud.radarInterval; drawRadar(P,G,enemies,game.allies); }
  }
  const markers=Array.from({length:C.director.maxActive+C.squad.size},()=>{
    const bar=document.createElement("div");
    bar.className="damageBar";bar.meter=document.createElement("i");bar.appendChild(bar.meter);$("targets").appendChild(bar);
    return bar;
  });
  const projected=new THREE.Vector3();
  function drawWounds(enemies,allies=[]){
    let index=0;
    for(const e of [...allies,...enemies]){
      if(e.dead||!e.marked||index===markers.length)continue;
      projected.copy(e.pos);projected.y+=2.22*e.def.scale-e.crouch*.34;projected.project(camera);
      if(Math.abs(projected.z)>1||Math.abs(projected.x)>1||Math.abs(projected.y)>1)continue;
      const bar=markers[index++];
      bar.hidden=false;
      bar.style.left=(50+50*projected.x)+"%";bar.style.top=(50-50*projected.y)+"%";
      bar.className=e.friend?"damageBar friend":"damageBar";
      bar.meter.style.transform="scaleX("+Math.max(0,e.hp/e.maxHp)+")";
    }
    while(index<markers.length)markers[index++].hidden=true;
  }
  const radarRange=C.hud.radarRange;
  let radarT=0;
  function drawCompass(P,G,enemies){
    const c=$("compass"), x=c.getContext("2d"), W2=c.width, H=c.height;
    x.clearRect(0,0,W2,H);
    const heading=((-P.yaw*180/Math.PI)%360+360)%360;
    const pxPerDeg=W2/110;
    x.textAlign="center";
    for(let d=-70;d<=70;d+=5){
      const deg=Math.round((heading+d)/5)*5;
      const off=(deg-heading)*pxPerDeg, sx=W2/2+off;
      if(sx<0||sx>W2) continue;
      const norm=((deg%360)+360)%360;
      const label=text().compass[norm/45];
      if(label){
        x.fillStyle=norm===0?"#ff7a5c":"rgba(232,240,242,.95)";
        x.font="700 26px 'Barlow Condensed','Arial Narrow',sans-serif";
        x.fillText(label,sx,30);
        x.fillRect(sx-1,38,2,12);
      } else if(norm%15===0){
        x.fillStyle="rgba(200,216,220,.55)"; x.fillRect(sx-1,40,2,9);
        x.font="500 15px ui-monospace,monospace"; x.fillStyle="rgba(180,198,202,.6)";
        x.fillText(String(norm).padStart(3,"0"),sx,26);
      } else { x.fillStyle="rgba(180,198,202,.32)"; x.fillRect(sx-.5,44,1.5,6); }
    }
    // hostile bearings
    for(const e of enemies){
      if(e.dead||!e.alerted) continue;
      const a=Math.atan2(e.pos.x-P.pos.x,-(e.pos.z-P.pos.z))*180/Math.PI;
      let d=((a-heading+540)%360)-180;
      if(Math.abs(d)>55) continue;
      const sx=W2/2+d*pxPerDeg;
      x.fillStyle=e.see?"#ff4b3e":"rgba(255,90,70,.55)";
      x.beginPath(); x.moveTo(sx,58); x.lineTo(sx-6,48); x.lineTo(sx+6,48); x.closePath(); x.fill();
    }
    x.fillStyle=W.def.accent||"#e9a13b";
    x.beginPath(); x.moveTo(W2/2,8); x.lineTo(W2/2-7,0); x.lineTo(W2/2+7,0); x.closePath(); x.fill();
    x.fillRect(W2/2-1,8,2,10);
  }

  function drawRadar(P,G,enemies,allies=[]){
    const c=$("radar"), x=c.getContext("2d"), S=c.width, C=S/2, range=radarRange, k=(S/2-8)/range;
    if(c.classList.contains?.("expanded")){drawPlan(x,S,W,P,enemies,range,allies);return;}
    x.clearRect(0,0,S,S);
    x.fillStyle="rgba(7,13,15,.88)"; x.fillRect(0,0,S,S);
    x.strokeStyle="rgba(140,180,188,.13)"; x.lineWidth=1;
    for(let i=1;i<=3;i++){ x.beginPath(); x.arc(C,C,(S/2-8)*i/3,0,TAU); x.stroke(); }
    x.beginPath(); x.moveTo(C,6); x.lineTo(C,S-6); x.moveTo(6,C); x.lineTo(S-6,C); x.stroke();
    const fx=-Math.sin(P.yaw), fz=-Math.cos(P.yaw), rx=Math.cos(P.yaw), rz=-Math.sin(P.yaw);
    const proj=(wx,wz)=>{ const dx=wx-P.pos.x, dz=wz-P.pos.z;
      return [C+(dx*rx+dz*rz)*k, C-(dx*fx+dz*fz)*k]; };
    if(W.radarEdges){
      x.strokeStyle="rgba(168,196,202,.44)";x.lineWidth=1.7;x.beginPath();
      for(const [ax,az,bx,bz] of W.radarEdges){
        if(Math.min(ax,bx)>P.pos.x+range||Math.max(ax,bx)<P.pos.x-range||
           Math.min(az,bz)>P.pos.z+range||Math.max(az,bz)<P.pos.z-range)continue;
        x.moveTo(...proj(ax,az));x.lineTo(...proj(bx,bz));
      }
      x.stroke();
    }
    // cover footprints, rotated into player-up space
    x.fillStyle="rgba(168,196,202,.34)";
    for(const b of W.colliders){
      if(b.dead||b.top<.9||b.bottom>1) continue;
      const cx=(b.minX+b.maxX)/2, cz=(b.minZ+b.maxZ)/2;
      if(Math.hypot(cx-P.pos.x,cz-P.pos.z)>range+8) continue;
      const pts=[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,b.maxZ],[b.minX,b.maxZ]].map(([a,bb])=>proj(a,bb));
      x.beginPath(); pts.forEach(([px,py],i)=>i?x.lineTo(px,py):x.moveTo(px,py));
      x.closePath(); x.fill();
      if(b.tag==="wall"){x.lineWidth=1.55;x.strokeStyle="#d6cead";x.stroke();}
    }
    for(const p of W.pickups){
      if(!p.ready) continue;
      const [px,py]=proj(p.pos.x,p.pos.z);
      if(px<4||py<4||px>S-4||py>S-4) continue;
      x.fillStyle=p.type==="health"?"#51d96e":p.type==="armor"?"#5fb6dd":"#e9a13b";
      x.fillRect(px-3,py-3,6,6);
    }
    for(const e of enemies){
      if(e.dead) continue;
      const d=e.pos.distanceTo(P.pos);
      let [px,py]=proj(e.pos.x,e.pos.z);
      if(d>range){
        const factor=(C-13)/Math.max(1,Math.hypot(px-C,py-C));
        px=C+(px-C)*factor;py=C+(py-C)*factor;
        x.strokeStyle="#ff9c78";x.lineWidth=2.8;
        x.beginPath();x.arc(px,py,5,0,TAU);x.stroke();continue;
      }
      const pulse=e.see?1+Math.sin(G.time*9)*.35:1;
      x.fillStyle=e.type==="warden"?"#ff1744":e.type==="heavy"?"#ff2c1e":e.alerted?"#ff5a44":"rgba(255,120,95,.75)";
      x.beginPath(); x.arc(px,py,(e.type==="warden"?7:e.type==="heavy"?6.5:4.6)*pulse,0,TAU); x.fill();
      x.strokeStyle="rgba(255,200,190,.8)"; x.lineWidth=1.4; x.stroke();
    }
    for(const a of allies)if(!a.dead){
      const [px,py]=proj(a.pos.x,a.pos.z);
      x.fillStyle="#51e5ff";x.strokeStyle="#092747";x.lineWidth=1.8;
      x.beginPath();x.arc(px,py,5.5,0,TAU);x.fill();x.stroke();
    }
    // view cone + player arrow
    const grad=x.createRadialGradient(C,C,0,C,C,S/2);
    grad.addColorStop(0,"rgba(200,230,240,.20)"); grad.addColorStop(1,"rgba(200,230,240,0)");
    x.fillStyle=grad; x.beginPath(); x.moveTo(C,C);
    x.arc(C,C,S/2-6,-Math.PI/2-.62,-Math.PI/2+.62); x.closePath(); x.fill();
    x.fillStyle="#f2f7f7"; x.beginPath();
    x.moveTo(C,C-10); x.lineTo(C-6.5,C+7); x.lineTo(C,C+3); x.lineTo(C+6.5,C+7);
    x.closePath(); x.fill();
    x.fillStyle="rgba(200,220,226,.75)";
    x.font="700 17px 'Barlow Condensed',sans-serif"; x.textAlign="center";
    const [nx,ny]=proj(P.pos.x,P.pos.z-1000);
    const a=Math.atan2(ny-C,nx-C);
    x.fillText(text().compass[0],C+Math.cos(a)*(C-15),C+Math.sin(a)*(C-15)+6);
  }

  return {renderer,camera,scene,sun,sunDir,rig,kick,WEAPONS,draw,resetFX,applyQuality,buildMap,clearMap,poseWeapon,
    animateSoldier,burst,sparks,dustP,spawnGlow,flashLight,DUST_TONE,spawnTracer,spawnDecal,impactFX,ejectShell};
}

// Canvas 2D compatibility renderer for browsers without WebGL 2. It uses
// the same Three scene, poses and materials. Inverse depth allows perspective
// correct interpolation and a single depth test for terrain, props and actors.
function canvasRenderer(world,materials,quality){
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{alpha:false});
  const matrix=new THREE.Matrix4(), instance=new THREE.Matrix4(), model=new THREE.Matrix4();
  const clip=new THREE.Matrix4(), frustum=new THREE.Frustum(), light=new THREE.Vector3();
  const texels=new WeakMap(), color=new THREE.Color();
  const tile=document.createElement("canvas");tile.width=tile.height=512;
  const painter=tile.getContext("2d",{willReadFrequently:true});
  let pixels,buffer,depth,weaponDepth,w,h,fogR,fogG,fogB,brightness,focus;
  const rgb=c=>color.set(c).getHex(THREE.SRGBColorSpace);
  function texture(map){
    if(!map?.image?.width)return null;
    if(texels.has(map))return texels.get(map);
    painter.clearRect(0,0,512,512);painter.drawImage(map.image,0,0,512,512);
    const data=painter.getImageData(0,0,512,512).data;texels.set(map,data);return data;
  }
  function resize(width,height){
    const s=Math.min(1,Math.sqrt((quality==="high"?345600:quality==="balanced"?224000:134400)/(width*height)));
    w=Math.max(1,Math.round(width*s));h=Math.max(1,Math.round(height*s));
    canvas.width=w;canvas.height=h;
    buffer=ctx.createImageData(w,h);pixels=buffer.data;depth=new Float32Array(w*h);weaponDepth=new Float32Array(w*h);
  }
  const temp=new Float32Array(5*65536);
  let tex,red,green,blue,opacity,multiply;
  function triangle(ax,ay,az,au,av,bx,by,bz,bu,bv,cx,cy,cz,cu,cv,shade){
    az=1/az;bz=1/bz;cz=1/cz;
    ax=w*.5+ax*focus*az;ay=h*.5-ay*focus*az;
    bx=w*.5+bx*focus*bz;by=h*.5-by*focus*bz;
    cx=w*.5+cx*focus*cz;cy=h*.5-cy*focus*cz;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
    if(x0>x1||y0>y1)return;
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(det)<.12)return;
    const da=(by-cy)/det,db=(cy-ay)/det,ea=(cx-bx)/det,eb=(ax-cx)/det;
    const r=red*shade,g=green*shade,b=blue*shade;
    au*=az*512;av*=az*512;bu*=bz*512;bv*=bz*512;cu*=cz*512;cv*=cz*512;
    for(let y=y0;y<=y1;y++){
      let a=(x0-cx)*da+(y-cy)*ea,bb=(x0-cx)*db+(y-cy)*eb;
      for(let x=x0,i=y*w+x0;x<=x1;x++,i++,a+=da,bb+=db){
        const c=1-a-bb;
        if(a<-.00001||bb<-.00001||c<-.00001)continue;
        const inv=az*a+bz*bb+cz*c;
        if(inv<=depth[i])continue;
        const z=1/inv, fog=Math.min(.88,Math.max(0,(z-12)*.006));
        let R=r,G=g,B=b;
        if(tex){
          const u=Math.floor((a*au+bb*bu+c*cu)*z)&511;
          const v=Math.floor((a*av+bb*bv+c*cv)*z)&511;
          const k=((511-v)*512+u)*4;
          if(tex[k+3]<90)continue;
          R*=tex[k]/255;G*=tex[k+1]/255;B*=tex[k+2]/255;
        }
        const j=i*4;
        if(multiply){
          pixels[j]*=R/Math.max(1,r);pixels[j+1]*=G/Math.max(1,g);pixels[j+2]*=B/Math.max(1,b);
          continue;
        }
        pixels[j]=(R+(fogR-R)*fog)*opacity+pixels[j]*(1-opacity);
        pixels[j+1]=(G+(fogG-G)*fog)*opacity+pixels[j+1]*(1-opacity);
        pixels[j+2]=(B+(fogB-B)*fog)*opacity+pixels[j+2]*(1-opacity);
        depth[i]=inv;
      }
    }
  }
  const near=.055;
  function clipTriangle(V,a,b,c,shade){
    const out=[];
    for(const [i,j] of [[a,b],[b,c],[c,a]]){
      const outside=V[i+2]<near;
      if(!outside) out.push([V[i],V[i+1],V[i+2],V[i+3],V[i+4]]);
      if(outside===(V[j+2]<near)) continue;
      const t=(near-V[i+2])/(V[j+2]-V[i+2]);
      out.push([lerp(V[i],V[j],t),lerp(V[i+1],V[j+1],t),near,lerp(V[i+3],V[j+3],t),lerp(V[i+4],V[j+4],t)]);
    }
    for(let k=1;k+1<out.length;k++)triangle(...out[0],...out[k],...out[k+1],shade);
  }
  function raster(geo,mat,m){
    const pos=geo.attributes.position,uv=geo.attributes.uv,idx=geo.index?.array;
    const V=pos.count>65536?new Float32Array(pos.count*5):temp;
    const count=idx?idx.length:pos.count;
    const colors=geo.attributes.color;
    const flipped=mat.map?.flipY===false;
    if(mat.map?.matrixAutoUpdate)mat.map.updateMatrix();
    const uvMatrix=mat.map?.matrix.elements;
    for(let i=0,k=0;i<pos.count;i++,k+=5){
      // getX/getY/getZ honor normalized integer attributes from optimized
      // GLBs; reading the raw Int16Array would explode the model scale.
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      V[k]=x*m[0]+y*m[4]+z*m[8]+m[12]; V[k+1]=x*m[1]+y*m[5]+z*m[9]+m[13];
      V[k+2]=-x*m[2]-y*m[6]-z*m[10]-m[14];
      const u=uv?.getX(i)??0,v=uv?.getY(i)??0;
      V[k+3]=uvMatrix?u*uvMatrix[0]+v*uvMatrix[3]+uvMatrix[6]:u;
      const t=uvMatrix?u*uvMatrix[1]+v*uvMatrix[4]+uvMatrix[7]:v;
      V[k+4]=flipped?1-t:t;
    }
    tex=texture(mat.map);opacity=mat.opacity;multiply=mat.blending===THREE.MultiplyBlending;
    const tint=rgb(mat.color);
    red=tint>>16;green=(tint>>8)&255;blue=tint&255;
    const lit=mat.isMeshBasicMaterial||mat.emissive?.r>.1;
    if(mat.emissive?.r>.2)red=Math.max(red,210);
    for(let i=0;i<count;i+=3){
      const a=5*(idx?idx[i]:i),b=5*(idx?idx[i+1]:i+1),c=5*(idx?idx[i+2]:i+2);
      const az=V[a+2],bz=V[b+2],cz=V[c+2];
      if(az<near&&bz<near&&cz<near)continue;
      const ax=V[a],ay=V[a+1],bx=V[b],by=V[b+1],cx=V[c],cy=V[c+1];
      const x1=bx-ax,y1=by-ay,z1=bz-az,x2=cx-ax,y2=cy-ay,z2=cz-az;
      const nx=y1*z2-y2*z1,ny=z1*x2-z2*x1,nz=x1*y2-x2*y1;
      const face=nx*ax+ny*ay+nz*az;
      if(mat.side===THREE.FrontSide&&face<=0)continue;
      const ndl=(-nx*light.x-ny*light.y+nz*light.z)/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
      const shade=lit?1.18:brightness*(.73+.49*Math.max(0,ndl)+.16*ndl);
      if(colors&&mat.vertexColors){
        color.fromBufferAttribute(colors,a/5).multiply(mat.color);
        const rgb=color.getHex(THREE.SRGBColorSpace);
        red=rgb>>16;green=(rgb>>8)&255;blue=rgb&255;
      }
      if(az<near||bz<near||cz<near)clipTriangle(V,a,b,c,shade);
      else triangle(ax,ay,az,V[a+3],V[a+4],bx,by,bz,V[b+3],V[b+4],cx,cy,cz,V[c+3],V[c+4],shade);
    }
  }
  const vector=new THREE.Vector3(), sprites=[];
  function render(scene,camera){
    scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const def=world.def;
    focus=h*.5/Math.tan(camera.fov*Math.PI/360);
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    light.set(...def.sun[2]).transformDirection(camera.matrixWorldInverse);
    const fog=rgb(def.sky.low),top=rgb(def.sky.top);
    fogR=fog>>16;fogG=(fog>>8)&255;fogB=fog&255;
    brightness=def.id==="frostbite"?.83:def.id==="sector9"?.95:1.05;
    depth.fill(0);sprites.length=0;
    for(let y=0;y<h;y++){
      const t=clamp(.8+(y-h*.5)/focus+.94*camera.rotation.x,0,1);
      const R=lerp(top>>16,fogR,t),G=lerp((top>>8)&255,fogG,t),B=lerp(top&255,fogB,t);
      for(let k=y*w*4,end=k+w*4;k<end;k+=4){
        pixels[k]=R;pixels[k+1]=G;pixels[k+2]=B;pixels[k+3]=255;
      }
    }
    const decals=[];
    function drawObject(o){
      if(o.userData.decal){decals.push(o);return;}
      if(o.isSprite){sprites.push(o);return;}
      if(!o.isMesh||o.material.isShaderMaterial||o.material.opacity<.15||o.material.blending===THREE.AdditiveBlending)return;
      if(!frustum.intersectsObject(o))return;
      if(!o.material.visible)return;
      const mat=o.material;
      if(!mat.color)return;
      if(o.isInstancedMesh){
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,instance);
          model.multiplyMatrices(o.matrixWorld,instance);
          matrix.multiplyMatrices(camera.matrixWorldInverse,model);
          if(matrix.elements[14]<-.1)raster(o.geometry,mat,matrix.elements);
        }
      }else{
        matrix.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
        raster(o.geometry,mat,matrix.elements);
      }
    }
    scene.traverseVisible(drawObject);
    for(const o of decals)if(frustum.intersectsObject(o)){
      matrix.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
      raster(o.geometry,o.material,matrix.elements);
    }
    if(world.shade)shadePixels(world.shade,camera,w,h,focus,pixels,depth);
    const worldDepth=depth;
    depth=weaponDepth;depth.fill(0);
    camera.traverseVisible(drawObject);
    depth=worldDepth;
    ctx.putImageData(buffer,0,0);
    // Particles use the same view transform and depth test as solid objects.
    for(const group of scene.children){
      if(!group.isPoints)continue;
      const a=group.geometry.attributes;
      for(let i=0;i<a.position.count;i++){
        const alpha=a.aAlpha.getX(i);
        if(alpha<.05)continue;
        vector.fromBufferAttribute(a.position,i).applyMatrix4(camera.matrixWorldInverse);
        const z=-vector.z;
        if(z<near)continue;
        const x=w*.5+vector.x*focus/z,y=h*.5-vector.y*focus/z;
        if(x<0||x>=w||y<0||y>=h||Math.max(depth[(y|0)*w+(x|0)],weaponDepth[(y|0)*w+(x|0)])>1/z)continue;
        ctx.fillStyle="#"+color.fromBufferAttribute(a.aColor,i).getHexString();
        const size=clamp(a.aSize.getX(i)*focus/z,1,23);
        ctx.globalAlpha=alpha*.65;
        ctx.beginPath();ctx.arc(x,y,size*.5,0,TAU);ctx.fill();
      }
    }
    for(const o of sprites){
      const map=o.material.map?.image;if(!map||o.material.opacity<.04)continue;
      vector.setFromMatrixPosition(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      const z=-vector.z;if(z<=near)continue;
      const x=w*.5+vector.x*focus/z,y=h*.5-vector.y*focus/z,size=o.scale.x*focus/z;
      if(x<0||x>w||y<0||y>h||depth[(y|0)*w+(x|0)]>1/(z-.12))continue;
      ctx.globalAlpha=o.material.opacity;
      ctx.drawImage(map,x-size/2,y-size/2,size,size);
    }
    ctx.globalAlpha=1;
  }
  return {domElement:canvas,shadowMap:{},cpu:true,setPixelRatio(){/* Resolution is capped by the pixel budget in resize. */},setSize:resize,render,
          setQuality(q){quality=q;}};
}
