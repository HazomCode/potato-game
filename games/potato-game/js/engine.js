// Pure simulation. Time is in seconds, coordinates in logical stage units.
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export class Game {
  constructor(config, random = Math.random) {
    this.c = config;
    this.random = random;
    this.pools = [false, true].map(hazard =>
      Object.keys(config.items).filter(key => Boolean(config.items[key].damage) === hazard)
    );
    this.width = config.world.height;
    this.ground = config.world.ground;
    this.reset('menu');
  }

  reset(mode = 'playing') {
    this.mode = mode;
    this.player = { x: this.width / 2, y: this.ground, vx: 0, vy: 0, fire: 0, immune: 0,
      stride: 0, bounce: 0 };
    this.lives = this.c.player.lives;
    this.level = this.bestCombo = 1;
    this.nextLevel = this.c.levels.firstTarget;
    this.combo = this.timer = this.score = this.caught = this.age = this.death = 0;
    this.spawnIn = this.c.levels.firstDrop;
    this.items = [];
    this.events = [];
  }

  resize(width, ground) {
    const ratio = width / this.width;
    this.player.x *= ratio;
    this.player.y += ground - this.ground;
    for (const item of this.items) {
      item.x *= ratio;
      item.y *= ground / this.ground;
    }
    this.width = width;
    this.ground = ground;
  }

  get multiplier() {
    const {limit, step} = this.c.combo;
    return Math.min(limit, 1 + Math.floor(this.combo / step));
  }

  emit(type, at = this.player, points = 0) {
    this.events.push({type, x: at.x, y: at.y, points, combo: this.combo});
  }

  pause() {
    if (this.mode === 'playing') this.mode = 'paused';
  }

  resume() {
    if (this.mode === 'paused') this.mode = 'playing';
  }

  jump() {
    if (this.mode !== 'playing' || this.player.y < this.ground || this.player.vy) return;
    this.player.vy = -this.c.player.jump;
    this.emit('jump');
  }

  between(min, max) {
    return min + this.random() * (max - min);
  }

  chooseItem() {
    const {levels, items} = this.c;
    const danger = Math.min(levels.maxDanger, levels.danger + this.level * levels.dangerStep);
    const pool = this.pools[Number(this.random() < danger)];
    let roll = this.random() * pool.reduce((sum, key) => sum + items[key].weight, 0);
    const key = pool.find(type => (roll -= items[type].weight) < 0);
    return key === 'heart' && this.lives >= this.c.player.maxLives ? 'potato' : key;
  }

  spawn() {
    const {levels, drops, items} = this.c;
    const type = this.chooseItem();
    const def = items[type];
    this.items.push({
      type, x: this.between(drops.margin, this.width - drops.margin), y: drops.startY,
      vx: this.between(-drops.drift, drops.drift),
      vy: Math.min(levels.speedCap, this.between(...drops.speed) + this.level * levels.speedPerLevel),
      phase: this.random() * Math.PI * 2, amplitude: this.between(...(def.amplitude || drops.amplitude)),
      angle: this.between(-drops.rotation, drops.rotation), spin: this.between(-drops.spin, drops.spin)
    });
  }

  award(item, event) {
    const {items, levels} = this.c;
    const points = items[item.type].points * this.multiplier *
      (this.player.fire > 0 ? items.chili.multiplier : 1);
    this.score += points;
    this.emit(event, item, points);
    while (this.score >= this.nextLevel) {
      this.level++;
      this.nextLevel += levels.baseTarget + this.level * levels.extraPerLevel;
      this.emit('level');
    }
  }

  collect(item) {
    const def = this.c.items[item.type];
    const p = this.player;
    if (def.damage) {
      if (p.fire > 0) return this.award(item, 'smash');
      if (p.immune > 0) return;
      this.lives = Math.max(0, this.lives - def.damage);
      this.combo = this.timer = 0;
      p.immune = this.c.player.immunity;
      this.emit('hit', item);
      if (!this.lives) {
        this.mode = 'dying';
        this.emit('over');
      }
      return;
    }
    this.combo++;
    this.timer = this.c.combo.seconds;
    this.bestCombo = Math.max(this.bestCombo, this.multiplier);
    p.bounce = 1;
    if (item.type === 'potato') this.caught++;
    if (def.duration) p.fire = def.duration;
    if (def.heal) this.lives = Math.min(this.c.player.maxLives, this.lives + def.heal);
    this.award(item, item.type);
  }

  move(dt, input) {
    const p = this.player, stats = this.c.player;
    const start = p.x;
    const speed = p.fire ? stats.boostSpeed : stats.speed;
    if (input.axis) p.x += input.axis * speed * dt;
    else if (input.target != null) {
      const follow = p.fire ? stats.boostFollow : stats.follow;
      p.x += (input.target - p.x) * (1 - Math.exp(-dt * follow));
    }
    p.x = clamp(p.x, stats.radius, this.width - stats.radius);
    p.vx = (p.x - start) / dt;
    p.stride += Math.abs(p.x - start) / stats.radius;
    if (p.vy || p.y < this.ground) {
      p.vy += stats.gravity * dt;
      p.y += p.vy * dt;
      if (p.y >= this.ground) {
        p.y = this.ground;
        p.vy = 0;
        p.bounce = 1;
        this.emit('land');
      }
    }
    p.immune = Math.max(0, p.immune - dt);
    p.fire = Math.max(0, p.fire - dt);
    p.bounce = Math.max(0, p.bounce - dt * 5);
    this.timer = Math.max(0, this.timer - dt);
    if (!this.timer) this.combo = 0;
  }

  update(dt, input = {}) {
    const {drops, levels, player} = this.c;
    if (this.mode === 'dying') {
      this.death += dt;
      if (this.death >= player.deathTime) this.mode = 'over';
      return;
    }
    if (this.mode !== 'playing') return;
    this.age += dt;
    this.move(dt, input);
    this.spawnIn -= dt;
    if (this.spawnIn <= 0) {
      this.spawn();
      if (this.level >= levels.doubleFrom && this.random() < levels.doubleChance) this.spawn();
      this.spawnIn += Math.max(levels.minInterval, levels.interval - this.level * levels.fasterBy)
        * this.between(...levels.jitter);
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i], r = this.c.items[item.type].radius;
      item.phase += dt * drops.sway;
      item.x += (item.vx + Math.sin(item.phase) * item.amplitude) * dt;
      item.y += item.vy * dt;
      item.angle += item.spin * dt;
      if (item.x < r || item.x > this.width - r) {
        item.x = clamp(item.x, r, this.width - r);
        item.vx = item.x === r ? Math.abs(item.vx) : -Math.abs(item.vx);
      }
      const distance = Math.hypot(item.x - this.player.x, item.y - this.player.y + player.radius);
      if (distance < (player.radius * player.bodyScale + r) * player.hitScale) {
        this.collect(item);
        this.items.splice(i, 1);
        if (this.mode === 'dying') break;
      } else if (item.y > this.ground + r * drops.missDepth) {
        if (item.type === 'potato') {
          if (this.combo >= this.c.combo.step) this.emit('miss', item);
          this.combo = this.timer = 0;
        }
        this.items.splice(i, 1);
      }
    }
  }
}
