// Orthographic z-buffer for the armory's textured, vertex-tinted GLBs.
// Runs only when the orbit or selection changes on devices without WebGL 2.
export function canvasPreview(T){
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
  const textures=new WeakMap(),buffers=new WeakMap();
  const point=new T.Vector3(),normal=new T.Vector3(),normalMatrix=new T.Matrix3();
  let w,h,frame,depth,scale;
  const limit=1300000;
  function setSize(width,height){
    const ratio=Math.min(devicePixelRatio,Math.sqrt(limit/(width*height)));
    w=canvas.width=Math.max(1,Math.round(width*ratio));
    h=canvas.height=Math.max(1,Math.round(height*ratio));
    canvas.style.width="100%";canvas.style.height="100%";
    frame=ctx.createImageData(w,h);
    depth=new Float32Array(w*h);
  }
  function pixels(map){
    if(textures.has(map))return textures.get(map);
    const surface=document.createElement("canvas");
    const {width,height}=map.image;
    surface.width=width;surface.height=height;
    const c=surface.getContext("2d");
    c.drawImage(map.image,0,0);
    const result={data:c.getImageData(0,0,width,height).data,width,height};
    textures.set(map,result);
    return result;
  }
  function draw(mesh){
    const geometry=mesh.geometry;
    const {position,uv,color,normal:normals}=geometry.attributes;
    const {data:tex,width,height}=pixels(mesh.material.map);
    const dst=frame.data;
    const v=buffers.get(geometry)||new Float32Array(position.count*8);
    buffers.set(geometry,v);
    const world=mesh.matrixWorld;
    normalMatrix.getNormalMatrix(world);
    for(let i=0,k=0;i<position.count;i++,k+=8){
      point.fromBufferAttribute(position,i).applyMatrix4(world);
      normal.fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();
      const {x,y,z}=normal;
      const key=Math.max(0,-.44*x+.66*y+.61*z);
      const rim=Math.max(0,.68*x+.5*y-.53*z);
      const spec=Math.pow(Math.max(0,-.24*x+.36*y+.9*z),22);
      const light=.66+.46*key+.46*rim+.32*spec;
      v[k]=w*.5+point.x*scale;v[k+1]=h*.5-point.y*scale;v[k+2]=point.z;
      v[k+3]=uv.getX(i)*(width-1);v[k+4]=uv.getY(i)*(height-1);
      v[k+5]=Math.pow(color.getX(i),.455)*light;
      v[k+6]=Math.pow(color.getY(i),.455)*light;
      v[k+7]=Math.pow(color.getZ(i),.455)*light;
    }
    const idx=geometry.index.array;
    for(let i=0;i<idx.length;i+=3){
      const a=8*idx[i],b=8*idx[i+1],c=8*idx[i+2];
      const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
      const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
      if(det>=-.001)continue;
      const xmin=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),xmax=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
      const ymin=Math.max(0,Math.ceil(Math.min(ay,by,cy))),ymax=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
      if(xmin>xmax||ymin>ymax)continue;
      const adx=(by-cy)/det,ady=(cx-bx)/det,bdx=(cy-ay)/det,bdy=(ax-cx)/det;
      for(let y=ymin;y<=ymax;y++){
        let u=(xmin-cx)*adx+(y-cy)*ady,t=(xmin-cx)*bdx+(y-cy)*bdy;
        for(let x=xmin,p=y*w+xmin;x<=xmax;x++,p++,u+=adx,t+=bdx){
          const q=1-u-t;
          if(u<-.00001||t<-.00001||q<-.00001)continue;
          const z=u*v[a+2]+t*v[b+2]+q*v[c+2];
          if(z<=depth[p])continue;
          depth[p]=z;
          const tx=Math.round(u*v[a+3]+t*v[b+3]+q*v[c+3]);
          const ty=Math.round(u*v[a+4]+t*v[b+4]+q*v[c+4]);
          const sample=4*(ty*width+tx),k=p*4;
          for(let j=0;j<3;j++){
            dst[k+j]=tex[sample+j]*(u*v[a+5+j]+t*v[b+5+j]+q*v[c+5+j]);
          }
          dst[k+3]=255;
        }
      }
    }
  }
  function render(scene,camera){
    scale=h*camera.zoom/(camera.top-camera.bottom);
    scene.updateMatrixWorld(true);
    depth.fill(-Infinity);frame.data.fill(0);
    scene.traverseVisible(o=>{if(o.isMesh)draw(o)});
    ctx.putImageData(frame,0,0);
  }
  return {domElement:canvas,setSize,render};
}
