// Precompute a seamless sky once on entry, shared by both rendering paths.
// The upper hemisphere follows Three's SphereGeometry UV convention.
export function sunset(T,def,cpu){
  const width=2048,height=512,tau=Math.PI*2;
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d"),image=ctx.createImageData(width,height);
  const dir=new T.Vector3(...def.sun[2]).normalize();
  const ramp=[def.sky.low,def.sky.mid,def.sky.top].map(c=>[c>>16,(c>>8)&255,c&255]);
  const cloud=new Float32Array(256*256);
  let seed=13;
  for(let i=0;i<cloud.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;cloud[i]=seed/4294967296;
  }
  const lerp=(a,b,u)=>a+(b-a)*u;
  const curve=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  function noise(x,y){
    const j=Math.floor(y),i=Math.floor(x),a=curve(x-i),b=curve(y-j);
    const top=(j&255)<<8,bot=((j+1)&255)<<8,l=i&255,r=(i+1)&255;
    return lerp(lerp(cloud[top+l],cloud[top+r],a),lerp(cloud[bot+l],cloud[bot+r],a),b);
  }
  const horizontal=new Float32Array(width);
  for(let x=0;x<width;x++)horizontal[x]=dir.z*Math.sin(tau*x/width)-dir.x*Math.cos(tau*x/width);
  for(let y=0;y<height;y++){
    const angle=(1-y/height)*Math.PI/2,h=Math.sin(angle),radius=Math.cos(angle);
    const k=h<.34?0:1,t=k?curve((h-.34)/.48):curve(h/.34);
    const base=ramp[k].map((a,i)=>lerp(a,ramp[k+1][i],t));
    for(let x=0;x<width;x++){
      const s=Math.max(0,1-horizontal[x]*radius-h*dir.y);
      const light=1/(1+22*s),a=x/width*16,b=y/height*16;
      const n=noise(a,b*2)*.54+noise(2*a,4*b)*.26+noise(5*a,10*b)*.14+noise(12*a,24*b)*.06;
      const haze=curve((n-.49)*4.7)*curve(h*12)*(1-curve((h-.45)*3));
      const rim=haze*(1-haze)*light;
      const halo=1/(1+240*s),disc=1-curve((s-.00032)*8500);
      const i=(y*width+x)*4;
      image.data[i]=base[0]+light*80+halo*85-haze*58+rim*140+disc*100;
      image.data[i+1]=base[1]+light*60+halo*81-haze*52+rim*87+disc*116;
      image.data[i+2]=base[2]+light*25+halo*60-haze*28+rim*38+disc*150;
      image.data[i+3]=255;
    }
  }
  if(cpu)return new Uint32Array(image.data.buffer);
  ctx.putImageData(image,0,0);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;map.name="coast/sunset";
  return map;
}

// Perspective-correct azimuth for the compatibility renderer. Fill the
// frame via 32-bit rows before drawing opaque geometry over the sky.
export function drawSunset(data,camera,w,h,focus,pixels){
  const out=new Uint32Array(pixels.buffer),step=1024/Math.PI;
  const pitch=camera.rotation.x,yaw=camera.rotation.y;
  const c=Math.cos(pitch),s=Math.sin(pitch);
  for(let y=0;y<h;y++){
    const v=(h*.5-y)/focus,z=c-v*s,up=v*c+s;
    // Interpolate over short spans instead of evaluating two inverse
    // trig functions per pixel. The panorama wraps at the azimuth seam.
    let u=-w*.5/focus,tx=1536+step*(yaw-Math.atan2(u,z));
    let ty=512-step*Math.atan2(up,Math.hypot(z,u));
    for(let x=0;x<w;x+=12){
      u=(x+12-w*.5)/focus;
      const next=1536+step*(yaw-Math.atan2(u,z)),row=512-step*Math.atan2(up,Math.hypot(z,u));
      let delta=next-tx;
      if(delta>1024)delta-=2048;
      if(delta< -1024)delta+=2048;
      const count=Math.min(12,w-x);
      for(let j=0;j<count;j++){
        const ix=(tx+j*delta/12)&2047;
        const iy=Math.min(511,Math.max(0,ty+j*(row-ty)/12))|0;
        out[y*w+x+j]=data[iy*2048+ix];
      }
      tx=next;ty=row;
    }
  }
}
