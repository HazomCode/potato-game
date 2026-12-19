// Web Audio lives in one gesture-unlocked context. All times are in seconds.
import { clamp, rand } from "./assets.js";
/* ============================== AUDIO SYNTH ============================== */
/* Every sound is synthesized: layered noise bursts + oscillator thumps for
   gunfire, filtered clicks for the action, a wind bed from looped noise. */
export const Snd = {
  ctx:null, master:null, noiseBuf:null, enabled:true, volume:.85, windGain:null,
  init(){
    if(this.ctx){ if(this.ctx.state==="suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    try { this.ctx = new AC(); } catch { return; }
    this.ctx.resume().catch(()=>{});
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value=-14; comp.ratio.value=5; comp.attack.value=.002; comp.release.value=.18;
    comp.connect(this.ctx.destination);
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? this.volume : 0;
    this.master.connect(comp);
    const len = this.ctx.sampleRate*2, buf = this.ctx.createBuffer(1,len,this.ctx.sampleRate);
    const d = buf.getChannelData(0); let last=0;
    for(let i=0;i<len;i++){ const w=Math.random()*2-1; last=(last+.02*w)/1.02; d[i]=w*.72+last*1.4; }
    this.noiseBuf = buf;
    this.startWind();
  },
  setVolume(v){ this.volume=v; if(this.master) this.master.gain.value = this.enabled?v:0; },
  setEnabled(on){ this.enabled=on; if(this.master) this.master.gain.value = on?this.volume:0; },
  out(pan){
    if(pan && this.ctx.createStereoPanner){ const p=this.ctx.createStereoPanner();
      p.pan.value=clamp(pan,-.85,.85); p.connect(this.master); return p; }
    return this.master;
  },
  noise(t,dur,{type="lowpass",freq=1200,q=.7,gain=.5,decay=.08,pan=0,rate=1}={}){
    const c=this.ctx, src=c.createBufferSource(); src.buffer=this.noiseBuf; src.loop=true;
    src.playbackRate.value=rate;
    const f=c.createBiquadFilter(); f.type=type; f.frequency.value=freq; f.Q.value=q;
    const g=c.createGain(); g.gain.setValueAtTime(gain,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+decay);
    src.connect(f); f.connect(g); g.connect(this.out(pan));
    src.start(t,Math.random()*1.4); src.stop(t+dur+.05);
    return f;
  },
  tone(t,{type="sine",from=120,to=50,gain=.5,decay=.15,pan=0}={}){
    const c=this.ctx, o=c.createOscillator(); o.type=type;
    o.frequency.setValueAtTime(from,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+decay);
    const g=c.createGain(); g.gain.setValueAtTime(gain,t);
    g.gain.exponentialRampToValueAtTime(.0001,t+decay);
    o.connect(g); g.connect(this.out(pan)); o.start(t); o.stop(t+decay+.05);
  },
  startWind(){
    const c=this.ctx, src=c.createBufferSource(); src.buffer=this.noiseBuf; src.loop=true; src.playbackRate.value=.4;
    const f=c.createBiquadFilter(); f.type="lowpass"; f.frequency.value=340; f.Q.value=.4;
    this.windGain=c.createGain(); this.windGain.gain.value=0;
    src.connect(f); f.connect(this.windGain); this.windGain.connect(this.master); src.start();
    const lfo=c.createOscillator(); lfo.frequency.value=.07;
    const lg=c.createGain(); lg.gain.value=140; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
  },
  wind(level){ if(this.windGain) this.windGain.gain.setTargetAtTime(level,this.ctx.currentTime,1.2); },
  shot(kind, vol=1, pan=0){
    if(!this.ctx) return; const t=this.ctx.currentTime;
    if(kind==="tt"||kind==="drum"){
      this.noise(t,.15,{type:"highpass",freq:1350,gain:.76*vol,decay:.044,pan});
      this.tone(t,{type:"triangle",from:kind==="tt"?205:235,to:65,gain:.63*vol,decay:.105,pan});
      this.noise(t+.012,.22,{freq:1500,gain:.5*vol,decay:.1,pan});
    } else if(kind==="ar"||kind==="ak"){
      this.noise(t,.2,{type:"highpass",freq:900,gain:.85*vol,decay:.055,pan});
      const f=this.noise(t,.3,{freq:3400,gain:.9*vol,decay:.13,pan});
      f.frequency.exponentialRampToValueAtTime(420,t+.13);
      this.tone(t,{type:"triangle",from:kind==="ak"?131:165,to:58,gain:.75*vol,decay:.11,pan});
      this.noise(t+.012,.4,{freq:700,gain:.22*vol,decay:.34,pan});           // tail echo
    } else if(kind==="shotgun"){
      this.noise(t,.25,{type:"highpass",freq:500,gain:1*vol,decay:.07,pan});
      const f=this.noise(t,.5,{freq:2100,gain:1.15*vol,decay:.24,pan});
      f.frequency.exponentialRampToValueAtTime(240,t+.24);
      this.tone(t,{from:110,to:38,gain:1.05*vol,decay:.22,pan});
      this.noise(t+.02,.7,{freq:480,gain:.3*vol,decay:.55,pan});
    } else if(kind==="sniper"){
      this.noise(t,.2,{type:"highpass",freq:1400,gain:.95*vol,decay:.05,pan});
      const f=this.noise(t,.6,{freq:4200,gain:1.1*vol,decay:.2,pan});
      f.frequency.exponentialRampToValueAtTime(300,t+.2);
      this.tone(t,{type:"triangle",from:140,to:42,gain:1*vol,decay:.26,pan});
      this.noise(t+.05,1.1,{freq:600,gain:.34*vol,decay:.9,pan});            // valley crack
      this.noise(t+.22,1.2,{freq:420,gain:.16*vol,decay:.9,pan:-pan*.6});
    } else { // enemy rifle, distance-rolled by the caller
      const f=this.noise(t,.25,{freq:2400,gain:.8*vol,decay:.1,pan});
      f.frequency.exponentialRampToValueAtTime(380,t+.1);
      this.tone(t,{type:"triangle",from:150,to:60,gain:.5*vol,decay:.09,pan});
    }
  },
  dryFire(){ if(!this.ctx)return; const t=this.ctx.currentTime;
    this.noise(t,.05,{type:"bandpass",freq:2600,q:6,gain:.5,decay:.04}); },
  click(t,freq=1900,g=.4){ if(!this.ctx)return; this.noise(t,.06,{type:"bandpass",freq,q:4,gain:g,decay:.05});
    this.tone(t,{type:"square",from:freq*.4,to:freq*.3,gain:g*.18,decay:.04}); },
  reload(kind){
    if(!this.ctx) return; const t=this.ctx.currentTime;
    if(kind==="shotgun"){ for(let i=0;i<4;i++){ this.click(t+.15+i*.3,1300,.42); this.click(t+.26+i*.3,900,.3); }
      this.click(t+1.42,800,.55); this.click(t+1.56,1500,.6); }
    else if(kind==="sniper"){ this.click(t+.1,1100,.45); this.click(t+.5,760,.4);
      this.click(t+1.15,980,.5); this.click(t+1.7,640,.55); this.click(t+1.95,1600,.65); }
    else { this.click(t+.08,1200,.45); this.noise(t+.3,.12,{freq:900,gain:.2,decay:.1});
      this.click(t+.85,900,.55); this.click(t+1.25,650,.5); this.click(t+1.42,1750,.7); }
  },
  pump(){ if(!this.ctx)return; const t=this.ctx.currentTime;
    this.click(t+.16,720,.5); this.click(t+.34,1250,.6); },
  bolt(){ if(!this.ctx)return; const t=this.ctx.currentTime;
    this.click(t+.18,980,.45); this.click(t+.42,680,.4); this.click(t+.68,1500,.55); },
  swap(){ if(!this.ctx)return; const t=this.ctx.currentTime;
    this.noise(t,.14,{freq:700,gain:.22,decay:.12}); this.click(t+.22,1400,.4); },
  hitmark(head,kill){
    if(!this.ctx) return; const t=this.ctx.currentTime;
    if(head){ this.tone(t,{type:"sine",from:2350,to:2300,gain:.34,decay:.22});
              this.tone(t,{type:"sine",from:3520,to:3480,gain:.14,decay:.14}); }
    else this.noise(t,.05,{type:"bandpass",freq:3100,q:5,gain:.32,decay:.05});
    if(kill){ this.tone(t+.02,{type:"triangle",from:660,to:660,gain:.16,decay:.12});
              this.tone(t+.09,{type:"triangle",from:990,to:990,gain:.15,decay:.18}); }
  },
  hurt(){ if(!this.ctx)return; const t=this.ctx.currentTime;
    this.tone(t,{type:"sawtooth",from:96,to:62,gain:.28,decay:.16});
    this.noise(t,.12,{freq:520,gain:.3,decay:.11}); },
  whiz(pan){ if(!this.ctx)return; const t=this.ctx.currentTime;
    const f=this.noise(t,.14,{type:"bandpass",freq:3400,q:9,gain:.2,decay:.12,pan});
    f.frequency.exponentialRampToValueAtTime(1500,t+.12); },
  step(sprint,surface){
    if(!this.ctx) return; const t=this.ctx.currentTime;
    const fq = surface==="snow"?520:surface==="sand"?640:980;
    this.noise(t,.1,{freq:fq,gain:sprint?.26:.15,decay:.085,rate:rand(.85,1.1)});
    if(surface==="snow") this.noise(t,.07,{type:"highpass",freq:2400,gain:.07,decay:.06});
  },
  land(){ if(!this.ctx)return; const t=this.ctx.currentTime;
    this.noise(t,.16,{freq:380,gain:.42,decay:.14}); this.tone(t,{from:82,to:48,gain:.3,decay:.13}); },
  explosion(vol=1,pan=0){
    if(!this.ctx) return; const t=this.ctx.currentTime;
    const f=this.noise(t,1.4,{freq:2600,gain:1.25*vol,decay:.7,pan});
    f.frequency.exponentialRampToValueAtTime(90,t+.7);
    this.tone(t,{from:88,to:26,gain:1.2*vol,decay:.9,pan});
    this.noise(t+.08,1.6,{freq:300,gain:.5*vol,decay:1.3,pan});
  },
  pickup(){ if(!this.ctx)return; const t=this.ctx.currentTime;
    this.tone(t,{type:"triangle",from:740,to:740,gain:.14,decay:.1});
    this.tone(t+.07,{type:"triangle",from:1108,to:1108,gain:.13,decay:.16}); },
  sting(win){
    if(!this.ctx) return; const t=this.ctx.currentTime;
    const notes = win ? [220,277,330,440] : [196,185,147,110];
    notes.forEach((n,i)=>{ this.tone(t+i*.16,{type:"triangle",from:n,to:n,gain:.2,decay:.9});
      this.tone(t+i*.16,{type:"sine",from:n*2,to:n*2,gain:.06,decay:.7}); });
    this.noise(t,.5,{freq:180,gain:.3,decay:.45});
  },
  horn(){ if(!this.ctx)return; const t=this.ctx.currentTime;
    [0,.42].forEach(o=>{ this.tone(t+o,{type:"sawtooth",from:174,to:172,gain:.1,decay:.34});
      this.tone(t+o,{type:"sawtooth",from:261,to:259,gain:.07,decay:.34}); }); }
};
