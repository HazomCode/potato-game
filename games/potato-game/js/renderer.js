import { colors, surface, sprites, sparkle, scenery, wordmark } from './assets.js';

function drawSprite(c, sprite, x, y, size, angle = 0, flip = false, stretch = 1) {
  const h = size * sprite.height / sprite.width;
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.scale(flip ? -1 : 1, stretch);
  c.drawImage(sprite,-size/2,-h/2,size,h);
  c.restore();
}

export class Renderer {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', {alpha:false});
    this.config = config;
    this.art = sprites(config.items);
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.light = surface(200,200);
    const glow = this.light.createRadialGradient(100,100,0,100,100,100);
    glow.addColorStop(0,'#ffbb3599'); glow.addColorStop(1,'#ff902000');
    this.light.fillStyle = glow;
    this.light.fillRect(0,0,200,200);
    this.clear();
  }

  localize(labels, ar) {
    this.logo = wordmark(labels,ar);
  }

  clear() {
    this.effects = [];
    this.shake = this.flash = this.time = 0;
    this.facingLeft = false;
  }

  resize(game, touch) {
    const rect = this.canvas.getBoundingClientRect();
    const {height,ground,touchGround,pixelRatioLimit} = this.config.world;
    this.h = height;
    this.w = height * rect.width / rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1,pixelRatioLimit);
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.c.setTransform(this.canvas.width/this.w,0,0,this.canvas.height/height,0,0);
    this.c.imageSmoothingQuality = 'medium';
    game.resize(this.w,touch ? touchGround : ground);
    this.makeBackground(game);
  }

  makeBackground(game) {
    this.menu = game.mode === 'menu';
    this.background = scenery(this.w,this.h,this.menu ? this.config.world.ground : game.ground,
      this.canvas.height / this.h,this.menu);
  }

  // Use copies of the same generated sprites for instructions and the HUD.
  stamp(target, type, size = 48) {
    const g = surface(size,size,2);
    g.drawImage(this.art.pieces[type],0,0,size,size);
    target.append(g.canvas);
  }

  intro() {
    const {w, c, art} = this;
    const t = this.motion.matches ? 0 : this.time;
    const x = w/2, y = 220 + 6*Math.sin(t*2);
    const size = Math.min(306,w*0.64);
    const spread = Math.min(w*0.39,294);
    c.drawImage(this.light.canvas,x-size,y-size,size*2,size*2);
    c.save();
    c.translate(x,y);
    c.rotate(t*0.045);
    const ray = c.createLinearGradient(0,0,0,-size);
    ray.addColorStop(0,'#ffea8c45'); ray.addColorStop(1,'#ffcf5000');
    c.fillStyle = ray;
    for(let i=0;i<18;i++){
      c.beginPath(); c.moveTo(0,0); c.lineTo(-size*0.072,-size); c.lineTo(size*0.072,-size);
      c.fill(); c.rotate(Math.PI/9);
    }
    c.restore();
    const floating = [['potato',-0.79,-0.4,0.26,-0.3],['star',0.78,-0.27,0.29,0.2],
      ['star',-1,0.23,0.19,-0.23],['chili',0.99,0.23,0.23,-0.1]];
    floating.forEach(([type,dx,dy,k,a],i)=>{
      const px=x+spread*dx, py=y+size*dy+8*Math.sin(t*1.7+i);
      const d=size*k;
      c.drawImage(this.light.canvas,px-d,py-d,d*2,d*2);
      drawSprite(c,art.pieces[type],px,py,d,a+0.1*Math.sin(t+i));
    });
    for(let i=0;i<15;i++){
      const a = i*2.4;
      sparkle(c,x+spread*Math.cos(a)*(0.56+i%4*0.21),y+size*0.42*Math.sin(a),
        (6+i%3*4)*(0.9+0.33*Math.sin(i+t*3)),i%2?'#fff9ca':'#ffd13d');
    }
    drawSprite(c,art.run[0],x-7,y,size,-0.1+0.026*Math.cos(t*2));
    drawSprite(c,this.logo,x,Math.min(432,379+0.095*w),Math.min(636,w*0.99),-0.035);
  }

  effect(e) {
    if (this.motion.matches) return;
    const hit = e.type === 'hit';
    if (hit || e.type === 'smash') {
      this.shake = hit?11:5;
      this.flash = hit?0.32:0;
    }
    const level = e.type === 'level';
    if (!(level || hit || e.points || e.type === 'land' || e.type === 'jump')) return;
    const color = hit ? colors.rose : (this.config.items[e.type]?.color || colors.gold);
    if(e.points) this.effects.push({x:e.x,y:e.y-25,vx:0,vy:-90,life:0.78,color,text:'+'+e.points});
    for(let i=0;i<(level?45:14);i++) {
      const a = Math.random()*Math.PI*2, speed = Math.random()*220+45;
      this.effects.push({
        x:level ? this.w*Math.random() : e.x, y:level ? this.h*0.2 : e.y,
        vx:Math.cos(a)*speed, vy:Math.sin(a)*speed-90,
        life:level?1.2:0.3+Math.random()*0.32, color:i%3?color:colors.cream
      });
    }
  }

  playfield(game,dt) {
    const {c,art,config} = this, p = game.player, r = config.player.radius;
    const t = this.motion.matches ? 0 : this.time;
    for(const item of game.items) {
      const def = config.items[item.type];
      const size = def.radius*2.6;
      if(def.damage) {
        c.save();
        c.shadowColor = '#ff354f'; c.shadowBlur = 14;
        drawSprite(c,art.pieces[item.type],item.x,item.y,size,item.angle);
        c.restore();
      } else {
        c.drawImage(this.light.canvas,item.x-size,item.y-size,2*size,2*size);
        drawSprite(c,art.pieces[item.type],item.x,item.y,size,item.angle);
      }
    }
    c.save();
    c.fillStyle = '#0c0a26a1';
    c.beginPath(); c.ellipse(p.x,game.ground,r*1.12,r*0.2,0,0,2*Math.PI); c.fill();
    const moving = Math.abs(p.vx)>5;
    if(moving) this.facingLeft = p.vx<0;
    const frame = p.vy ? 0 : moving ? [0,1,2,1][Math.floor(p.stride*1.6)%4] : t%3.2>3.06?3:1;
    const death = this.motion.matches ? 0 : game.death/config.player.deathTime;
    const cy = p.y-r*1.12 + death*(death*450-240);
    if(p.fire) {
      c.drawImage(this.light.canvas,p.x-r*2.7,cy-r*2.7,r*5.4,r*5.4);
      c.shadowColor='#ff6921'; c.shadowBlur=20;
      if(dt && !this.motion.matches) this.effects.push({x:p.x+(Math.random()-0.5)*r*2,
        y:p.y-10,vx:-p.vx*0.15,vy:-260,life:0.35,color:'#ffa12a'});
    }
    if(p.immune && !game.death) c.globalAlpha = this.motion.matches?0.65:0.65+0.34*Math.cos(t*28);
    drawSprite(c,art.run[frame],p.x+(this.facingLeft?3:-3),cy,r*3.02,
      death*6 + Math.max(-0.18,Math.min(p.vx/3900,0.18)),this.facingLeft,
      1-Math.sin(p.bounce*Math.PI)*0.14+Math.sin(t*4)*0.016);
    c.restore();
    for(const fx of this.effects) {
      fx.x += fx.vx*dt; fx.y += fx.vy*dt; fx.life -= dt;
      c.globalAlpha = Math.max(0, Math.min(1,fx.life*4));
      if(fx.text) {
        c.textAlign = 'center'; c.font = '900 25px sans-serif';
        c.strokeStyle=colors.ink; c.lineWidth=5; c.strokeText(fx.text,fx.x,fx.y);
        c.fillStyle=colors.cream; c.fillText(fx.text,fx.x,fx.y);
      } else {
        fx.vy += dt*430;
        sparkle(c,fx.x,fx.y,Math.min(8,fx.life*18),fx.color);
      }
    }
    c.globalAlpha = 1;
    this.effects = this.effects.filter(fx=>fx.life>0);
  }

  draw(game,dt) {
    if(this.menu !== (game.mode === 'menu')) this.makeBackground(game);
    if(game.mode==='paused' || game.mode==='over') dt=0;
    this.time += dt;
    const c = this.c;
    c.drawImage(this.background,0,0,this.w,this.h);
    c.save();
    if(this.shake>0) {
      c.translate(Math.sin(this.time*126)*this.shake,Math.cos(this.time*104)*this.shake/2);
      this.shake = Math.max(0,this.shake-45*dt);
    }
    if(this.menu) this.intro();
    else this.playfield(game,dt);
    c.restore();
    if(this.flash>0) {
      c.fillStyle = 'rgba(255,42,75,'+this.flash+')';
      c.fillRect(0,0,this.w,this.h);
      this.flash = Math.max(0,this.flash-dt*1.5);
    }
  }
}
