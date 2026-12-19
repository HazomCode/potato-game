// Ground shading for low-power renderers. Project the walls, tree crowns and
// low cover onto one mask in world space. No per-object shadow draw calls.
export function groundShade(T,W,hardware,cpu){
  const canvas=document.createElement("canvas"),size=1024;
  canvas.width=canvas.height=size;
  const g=canvas.getContext("2d"),extent=2*(W.bounds+3),k=size/extent;
  const [a,b,c]=W.def.sun[2],dx=-a/Math.max(.45,b),dz=-c/Math.max(.45,b);
  g.translate(size/2,size/2);g.scale(k,k);
  g.fillStyle="#131c2c";
  // The imported sectors are indoors. Short contact shadows around the
  // actual wall cross sections preserve doorways in the floor mask.
  if(W.def.glb&&W.radarEdges){
    g.strokeStyle="#131c2c";g.lineCap="round";g.beginPath();
    for(const [x,z,u,v] of W.radarEdges){g.moveTo(x,z);g.lineTo(u,v);}
    g.globalAlpha=.34;g.lineWidth=1.32;g.stroke();
    g.globalAlpha=.82;g.lineWidth=.47;g.stroke();g.globalAlpha=1;
  }
  function cast(x,z,w,d,h){
    if(W.def.glb)h=Math.min(.45,h*.19);
    const u=dx*h,v=dz*h;
    if(u<0){x+=w;w=-w;}if(v<0){z+=d;d=-d;}
    g.beginPath();g.moveTo(x,z);g.lineTo(x+w,z);g.lineTo(x+w+u,z+v);
    g.lineTo(x+w+u,z+d+v);g.lineTo(x+u,z+d+v);g.lineTo(x,z+d);g.closePath();g.fill();
  }
  for(const c of W.colliders){
    if(c.tag==="barrel"||c.tag==="wall"||c.tag==="parapet"||c.top<.3)continue;
    if(c.bottom>1&&c.tag!=="ceiling")continue;
    cast(c.minX,c.minZ,c.maxX-c.minX,c.maxZ-c.minZ,c.top);
    if(c.tag==="tree"){
      const x=(c.maxX+c.minX)/2+dx*c.top,z=(c.maxZ+c.minZ)/2+dz*c.top;
      for(let i=0;i<15;i++){
        g.beginPath();g.ellipse(x,z,1.6+Math.sin(i*7)*.66,.22,i*2.41,0,Math.PI*2);g.fill();
      }
    }
  }
  // Blur at mask resolution and retain a diffuse contact shadow under cover.
  const out=document.createElement("canvas");out.width=out.height=size;
  const ctx=out.getContext("2d");ctx.filter="blur(1.35px)";ctx.drawImage(canvas,0,0);ctx.filter="none";
  if(cpu)return {data:ctx.getImageData(0,0,size,size).data,k};
  const map=new T.CanvasTexture(out);map.colorSpace=T.SRGBColorSpace;
  const mat=new T.MeshBasicMaterial({transparent:true,map,opacity:hardware?.12:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const plane=new T.Mesh(new T.PlaneGeometry(extent,extent),mat);
  plane.position.y=W.def.glb?.016:.078;plane.rotation.x=-Math.PI/2;plane.renderOrder=2;W.group.add(plane);
  return plane;
}

// Sample the same mask after rasterization on Canvas. Reconstruct the ground
// position from the inverse depth buffer so walls and view models stay intact.
export function shadePixels(mask,camera,w,h,focus,pixels,depth){
  const m=camera.matrixWorld.elements;
  for(let y=0;y<h;y++){
    const v=(h*.5-y)/focus;
    for(let x=0,i=w*y;x<w;x++,i++){
      if(!depth[i]||depth[i]>1.2)continue;
      const u=(x-w*.5)/focus,z=1/depth[i];
      const height=m[13]+(m[1]*u+m[5]*v-m[9])*z;
      if(height>.35||height<-.02)continue;
      const sx=(512+mask.k*(m[12]+(m[0]*u+m[4]*v-m[8])*z))|0;
      const sy=(512+mask.k*(m[14]+(m[2]*u+m[6]*v-m[10])*z))|0;
      if(sx<0||sy<0||sx>=1024||sy>=1024)continue;
      const a=mask.data[4*(sy*1024+sx)+3]/255*Math.min(1,(.35-height)*4);
      pixels[4*i]*=1-.42*a;pixels[4*i+1]*=1-.39*a;pixels[4*i+2]*=1-.31*a;
    }
  }
}
