import {canvasPreview} from "./preview-canvas.js";
import {THREE as T} from "./assets.js?v=patrol-20261219";
import {loadModel} from "./equipment.js?v=patrol-20261219";

const $=id=>document.getElementById(id);
let ar=true;
try{ar=localStorage.getItem("hub_lang")!=="en";}catch{}
document.documentElement.lang=ar?"ar":"en";
$("surfaces").textContent=ar?"الخامات":"Textures";
const catalogue=[
  ["operator","OPERATOR","جندي الصحراء","Desert operator"],
  ["blacksquad","BLACK SQUAD","حارس الفرقة السوداء","Black Squad warden"],
  ["m4","M4","كاربين","Carbine"],
  ["ak","AK","بندقية خشبية","Wood-stock rifle"],
  ["bullpup","BP-9","بولباب مستقبلي","Sci-fi bullpup rifle"],
  ["drum","KP-31","رشاش بمخزن طبلة","Drum-fed SMG"],
  ["psg1","PSG1","قنّاصة دقيقة","Marksman rifle"],
  ["pistol","P9","مسدس تجريبي","Concept pistol"],
  ["tt","TT","مسدس","Sidearm"],
  ["knife","KNIFE","سكين تكتيكي","Tactical knife"],
  ["smoke","M18","قنبلة دخان","Smoke grenade"],
  ["frag","M26","قنبلة شظايا","Frag grenade"]
];
const viewport=$("viewport"),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,40);
camera.position.z=6;
let renderer;
try{
  const canvas=document.createElement("canvas");
  const context=canvas.getContext("webgl2",{antialias:true,alpha:true});
  if(context){
    renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.05;
    if(T.RoomEnvironment){
      const gen=new T.PMREMGenerator(renderer),room=new T.RoomEnvironment();
      scene.environment=gen.fromScene(room,.04).texture;
      scene.environmentIntensity=.72;gen.dispose();room.dispose();
    }
  }
}catch(e){console.warn(e);renderer=null;}
renderer??=canvasPreview(T);
viewport.appendChild(renderer.domElement);
scene.add(new T.HemisphereLight(0xfff9ed,0x89857e,1.48));
for(const [x,y,z,tint,power] of [[-2,4,4,0xffedce,2.1],[3,2,-3,0xf0f7ff,3.5],[2,0,4,0xc9deff,.95]]){
  const key=new T.DirectionalLight(tint,power);key.position.set(x,y,z);scene.add(key);
}
const turntable=new T.Group();
scene.add(turntable);
const downloadURL=id=>new URL("../models/optimized/"+id+".glb.b64?v=v2-20261219",import.meta.url).href;
let index=0,spin=false,zoom=1,yaw=0,pitch=0,size=new T.Vector3(1,1,1),dirty=true,serial=0;
function fit(){
  const w=viewport.clientWidth,h=viewport.clientHeight;
  const aspect=w/h;
  const height=Math.max(size.x/(aspect*(w<600?.88:.81)),size.y/(w<600?.58:.76),size.z/.8);
  camera.left=-height*aspect/2;camera.right=-camera.left;
  camera.top=height/2;camera.bottom=-camera.top;
  camera.zoom=zoom;camera.updateProjectionMatrix();dirty=true;
}
function resize(){
  renderer?.setSize(viewport.clientWidth,viewport.clientHeight);
  fit();
}
new ResizeObserver(resize).observe(viewport);
function setSpin(on){spin=on;$("spin").setAttribute("aria-pressed",String(on))}
function reset(){
  yaw=index===0?-.14:-.31;pitch=index===0?.035:.18;zoom=1;setSpin(false);fit();
}
async function display(i){
  const token=++serial;
  index=(i+catalogue.length)%catalogue.length;
  const [id,title,arabic,english]=catalogue[index];
  $("number").textContent="BL   /   "+String(index+1).padStart(2,"0")+"    —    "+String(catalogue.length).padStart(2,"0");
  $("name").textContent=title;$("subtitle").textContent=ar?arabic:english;
  $("save").href=downloadURL(id);$("save").download=id+".glb.b64";
  [...$("items").children].forEach((b,j)=>b.setAttribute("aria-pressed",String(j===index)));
  $("message").textContent=ar?"جاري التحميل…":"Loading…";
  turntable.clear();dirty=true;
  try{
    const model=(await loadModel(id)).clone();
    const bounds=new T.Box3().setFromObject(model);
    if(id==="operator"){
      const sling=(await loadModel("m4")).clone();
      sling.scale.setScalar(.762);sling.rotation.z=-.86;sling.position.set(.064,1.33,.271);
      model.add(sling);
    }
    if(token!==serial)return;
    bounds.getSize(size);model.position.sub(bounds.getCenter(new T.Vector3()));
    turntable.add(model);$("message").textContent="";reset();
  }catch(error){
    if(token===serial)$("message").textContent=ar?"تعذّر فتح المجسّم. اضغط على اسمه لإعادة المحاولة.":"Model unavailable. Select it to retry.";
    console.error(error);
  }
}
catalogue.forEach(([id,title],i)=>{
  const b=document.createElement("button");b.className="item";
  b.innerHTML="<span>"+String(i+1).padStart(2,"0")+"</span>"+title;b.onclick=()=>display(i);$("items").appendChild(b);
});
function magnify(ratio){zoom=T.MathUtils.clamp(zoom*ratio,.55,3.4);fit()}
for(const [id,arabic,english] of [["spin","تدوير","Rotate"],["zoomIn","تكبير","Zoom in"],["zoomOut","تصغير","Zoom out"],["reset","ضبط العرض","Reset view"],["save","تحميل المجسّم","Download model"]]){
  $(id).title=ar?arabic:english;$(id).setAttribute("aria-label",$(id).title);
}
$("hint").textContent=ar?"اسحب لتدوير المجسّم":"Drag to rotate";
$("spin").onclick=()=>setSpin(!spin);$("reset").onclick=reset;
$("zoomIn").onclick=()=>magnify(1.2);$("zoomOut").onclick=()=>magnify(1/1.2);
$("prev").onclick=()=>display(index-1);$("next").onclick=()=>display(index+1);
const fingers=new Map();
viewport.onpointerdown=e=>{setSpin(false);fingers.set(e.pointerId,e);viewport.setPointerCapture(e.pointerId)};
viewport.onlostpointercapture=e=>fingers.delete(e.pointerId);
viewport.onpointermove=e=>{
  const old=fingers.get(e.pointerId);if(!old)return;
  fingers.set(e.pointerId,e);
  if(fingers.size===2){
    const other=[...fingers.values()].find(f=>f.pointerId!==e.pointerId);
    const distance=f=>Math.hypot(f.clientX-other.clientX,f.clientY-other.clientY);
    magnify(distance(e)/Math.max(distance(old),1));return;
  }
  yaw+=(e.clientX-old.clientX)*.009;
  pitch=T.MathUtils.clamp(pitch+(e.clientY-old.clientY)*.008,-1.55,1.55);dirty=true;
};
viewport.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001))};
window.onkeydown=e=>{
  if(e.key==="ArrowLeft")display(index-1);
  if(e.key==="ArrowRight")display(index+1);
  if(e.key==="Escape")reset();
};
let last=0;
function draw(t){
  if(spin)yaw+=Math.min(64,t-last)*.00063;
  if(spin||dirty){
    turntable.rotation.set(pitch,yaw,0,"XYZ");renderer?.render(scene,camera);dirty=false;
  }
  last=t;requestAnimationFrame(draw);
}
resize();display(0);requestAnimationFrame(draw);
