import { DIFFS, TOWERS, ENEMIES, ABILITIES, hpScale, waveComp } from "./config.js?v=front1";
import { path, pathLength, posAt, TOTAL_WAVES, sectorFor, map } from "./maps.js?v=front1";
import { S, diffKey, statsFor, interestNow, maybeSaveBest, redeploy, savePlan } from "./state.js?v=front1";
import { SND } from "./audio.js?v=front1";

let hooks = {
  banner: () => {},
  refreshAll: () => {},
  refreshHUD: () => {},
  refreshDock: () => {},
  showOverlay: () => {},
  onDecal: () => {}
};

export function bindEngineHooks(next) {
  hooks = { ...hooks, ...next };
}

export function burst(x, y, color, n, power = 130, gravity = 240) {
  n = Math.min(n, 400 - S.parts.length);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.22 + Math.random() * 0.78) * power;
    S.parts.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 26,
      ttl: 0.4 + Math.random() * 0.45,
      max: 0.85,
      color,
      gravity,
      r: 1.5 + Math.random() * 2.5
    });
  }
}

export function startWave() {
  if (S.waveActive || S.over || (S.won && !S.endless)) return;
  if (!S.towers.some(t => !TOWERS[t.type].income && !TOWERS[t.type].airOnly)) {
    hooks.banner("ابني سلاح يقدر يضرب أهداف برّية الأول");
    SND.error();
    return;
  }
  savePlan();
  S.moving = false;
  S.wave++;
  S.queue = waveComp(S.wave).slice();
  S.waveSize = S.queue.length;
  S.spawnT = 0.18;
  S.waveActive = true;
  S.leaksThisWave = 0;
  S.paused = false;
  SND.wave();
  const alert = {
    5: "دبابات تقيلة جاية، جهّز قنّاص يخترق الدرع",
    6: "المروحيات وصلت، جهّز مضاد طيران",
    8: "عربات الصيانة بتصلّح الوحدات القريبة",
    11: "التشويش بيبطّأ إطلاق النار في الدائرة البنفسجي",
    14: "الجرّافات بتقاوم مدفع التبريد",
    16: "مقاتلات سريعة في الطريق"
  }[S.wave];
  if (S.wave % 10 === 0) hooks.banner("تحذير! " + ENEMIES[S.queue.at(-1)].name + " في الطريق");
  else if (alert) hooks.banner(alert);
  hooks.refreshAll();
}

export function spawn(type, dist = 0) {
  const d = ENEMIES[type];
  const w = Math.max(1, S.wave);
  const hp = Math.round(d.hp * hpScale(w) * DIFFS[diffKey].hp);
  const p = posAt(dist);
  const e = {
    type, def: d, hp, maxHp: hp, dist,
    speed: d.speed * (0.94 + Math.random() * 0.12) * (1 + Math.min(0.35, (w - 1) * 0.012)),
    reward: Math.max(1, Math.round(d.reward * (1 + (w - 1) * 0.01) * DIFFS[diffKey].reward)),
    slowT: 0, slowF: 1, burnT: 0, burnDps: 0, dead: false,
    wob: Math.random() * Math.PI * 2,
    dustT: Math.random() * 0.5,
    flash: 0, x: p.x, y: p.y, ang: p.ang
  };
  S.enemies.push(e);
  return e;
}

export function damage(e, raw, opts = {}) {
  if (e.dead) return;
  const armor = opts.pierce ? 0 : (e.def.armor || 0);
  if (armor > 0 && !opts.pierce) SND.armorClank();
  e.hp -= raw * (1 - armor);
  e.flash = 0.09;
  if (opts.slow && !e.def.resist) {
    e.slowT = Math.max(e.slowT, 1.8);
    e.slowF = 1 - opts.slow;
  }
  if (e.hp <= 0) kill(e);
}

function kill(e) {
  if (e.dead) return;
  e.dead = true;
  S.stats.kills++;
  S.gold += e.reward;
  S.stats.earned += e.reward;
  S.score += e.reward * 10 + (e.def.boss ? 2500 : 0);

  burst(e.x, e.y, "#ffac4f", e.def.boss ? 52 : 14, e.def.boss ? 250 : 135);
  hooks.onDecal(e.def.boss ? "boss" : "debris", e.x, e.y + 4, e.def.boss ? 36 : e.def.r * 0.9);
  S.texts.push({ x: e.x, y: e.y - 18, txt: `+${e.reward}`, ttl: 0.85, color: "#fde047" });

  if (e.def.split) {
    spawn("mini", Math.max(0, e.dist - 14));
    spawn("mini", Math.min(pathLength - 4, e.dist + 16));
  }
  if (e.def.boss) {
    S.stats.bosses++;
    S.shake = 0.42;
    SND.boom();
    hooks.banner(`<span class='g'>تم تدمير ${e.def.name}!</span> +${e.reward} ◆`, 3000);
  }
}

function leak(e) {
  e.dead = true;
  S.lives -= e.def.lives;
  S.leaksThisWave++;
  S.stats.leaked++;
  S.shake = 0.34;
  SND.leak();
  burst(path.at(-1).x, path.at(-1).y, "#fb7185", 24, 195);
  if (S.lives <= 0) {
    S.lives = 0;
    S.over = true;
    S.waveActive = false;
    maybeSaveBest();
    SND.lose();
    hooks.showOverlay(false);
  }
  hooks.refreshHUD();
}

function endWave() {
  S.waveActive = false;
  S.projs = [];
  S.freezeT = S.overdriveT = 0;
  for (const t of S.towers) { t.target = null; t.cool = 0; t.jammed = false; }
  const bonus = 20 + S.wave * 2;
  const perfect = S.leaksThisWave === 0 ? 15 : 0;
  if (perfect) S.stats.perfect++;
  let income = 0;
  S.towers.forEach((t) => { income += statsFor(t.type, t.lvl).income; });
  const interest = interestNow();
  const total = bonus + perfect + income + interest;
  S.gold += total;
  S.stats.earned += total;
  S.stats.interest += interest;
  S.score += S.wave * 100 + (perfect ? 300 : 0);
  maybeSaveBest();
  SND.coin();
  if (S.wave === TOTAL_WAVES && !S.endless) {
    S.won = true;
    SND.win();
    hooks.showOverlay(true);
  } else if (S.sector !== sectorFor(S.wave + 1)) {
    redeploy(sectorFor(S.wave + 1));
    hooks.banner(`وصلنا ${map.name} · +${total} ◆<br>اتنقلت دفاعاتك بترقياتها. تقدر تغيّر أماكنها مجانًا.`, 4400);
  } else {
    hooks.banner(`الموجة ${S.wave} ${perfect ? "مثالية" : "انتهت"} · <span class="g">+${total} ◆</span>`, 2000);
  }
  savePlan();
  hooks.refreshAll();
}

export function continueEndless() {
  if (!S.won || S.endless) return;
  S.endless = true;
  redeploy(sectorFor(S.wave + 1));
  savePlan();
  hooks.refreshAll();
}

export function useAbility(key) {
  if (!S.waveActive || S.over || S.paused || S.cooldowns[key] > 0) return;
  if (key === "meteor") {
    if (!S.enemies.length) { hooks.banner("مفيش أعداء على الخريطة."); return; }
    const dmg = 200 + S.wave * 38;
    S.meteorFlash = 1;
    S.enemies.slice().forEach((e) => {
      burst(e.x, e.y - 6, "#fb923c", 12, 210);
      hooks.onDecal("scorch", e.x, e.y + 4, 24);
      damage(e, dmg, { pierce: true });
    });
    S.shake = 0.55;
    SND.boom();
    hooks.banner("الغارة أصابت كل الأعداء!", 1800);
  } else if (key === "freeze") {
    if (!S.enemies.length) { hooks.banner("الخريطة فاضية."); return; }
    S.freezeT = 4;
    SND.ability();
    hooks.banner("تعطيل العدو لمدة ٤ ثواني", 1800);
  } else if (key === "overdrive") {
    S.overdriveT = 8;
    SND.ability();
    hooks.banner("تعزيز سرعة الإطلاق لمدة ٨ ثواني", 2000);
  }
  S.cooldowns[key] = ABILITIES[key].cd;
  hooks.refreshDock();
}

function pickTarget(t, st) {
  const d = TOWERS[t.type];
  let best = null;
  let bestV = -Infinity;
  for (let i = 0; i < S.enemies.length; i++) {
    const e = S.enemies[i];
    if (e.dead || (e.def.flying && !d.air) || (d.airOnly && !e.def.flying)) continue;
    const dd = Math.hypot(e.x - t.x, e.y - t.y);
    if (dd > st.range) continue;
    const v = t.mode === "strong" ? e.hp : t.mode === "close" ? -dd : e.dist;
    if (v > bestV) { bestV = v; best = e; }
  }
  return best;
}

function fire(t, st, target) {
  const d = TOWERS[t.type];
  t.recoil = 1;

  if (t.type === "lightning") {
    SND.zap();
    let from = { x: t.x, y: t.y - 36 };
    let cur = target;
    const hit = [];
    let dmg = st.dmg;
    for (let i = 0; i < st.chain && cur; i++) {
      S.bolts.push({ x1: from.x, y1: from.y, x2: cur.x, y2: cur.y - (cur.def.flying ? 18 : 0), ttl: 0.16 });
      hit.push(cur);
      damage(cur, dmg, {});
      dmg *= 0.72;
      from = { x: cur.x, y: cur.y - (cur.def.flying ? 18 : 0) };
      let next = null;
      let nd = 122;
      S.enemies.forEach((e) => {
        if (!e.dead && !hit.includes(e)) {
          const dd = Math.hypot(e.x - from.x, e.y - from.y);
          if (dd < nd) { nd = dd; next = e; }
        }
      });
      cur = next;
    }
    return;
  }

  SND.shoot(t.type);
  const mx = t.x + Math.cos(t.ang) * (t.type === "sniper" ? 36 : 22);
  const my = t.y - 7 + Math.sin(t.ang) * (t.type === "sniper" ? 36 : 22);

  if (t.type === "flame") {
    // Cone test via the dot product, independent of the ±π angle boundary.
    const angle = Math.atan2(target.y - t.y, target.x - t.x);
    for (const e of S.enemies.slice()) {
      if (e.dead || e.def.flying) continue;
      const dx = e.x - t.x, dy = e.y - t.y;
      const len = Math.hypot(dx, dy);
      if (len > st.range || dx * Math.cos(angle) + dy * Math.sin(angle) < len * 0.85) continue;
      damage(e, st.dmg);
      e.burnDps = Math.max(e.burnDps, st.dmg * 0.95);
      e.burnT = 2;
    }
    S.beams.push({ x1: t.x, y1: t.y, angle, len: st.range, flame: true, ttl: 0.18, max: 0.18 });
    return;
  }

  if (t.type === "sniper") {
    S.beams.push({ x1: mx, y1: my, x2: target.x, y2: target.y - (target.def.flying ? 18 : 0), ttl: 0.2, max: 0.2 });
    damage(target, st.dmg, { pierce: true });
    burst(target.x, target.y - (target.def.flying ? 18 : 0), "#fde047", 9, 150);
    return;
  }

  if (t.type === "cannon") {
    burst(mx, my, "rgba(203,213,225,0.65)", 5, 55, -35);
  }

  S.projs.push({
    x: mx, y: my, target, tx: target.x, ty: target.y - (target.def.flying ? 18 : 0),
    speed: t.type === "cannon" ? 390 : t.type === "rockets" ? 330 : 590,
    type: t.type, dmg: st.dmg, splash: st.splash, slow: st.slow, pierce: Boolean(d.pierce), color: d.color
  });
}

export function update(dt) {
  if (S.paused || S.over || (S.won && !S.endless)) return;
  S.time += dt;

  if (S.waveActive) Object.keys(S.cooldowns).forEach((k) => { S.cooldowns[k] = Math.max(0, S.cooldowns[k] - dt); });
  S.freezeT = Math.max(0, S.freezeT - dt);
  S.overdriveT = Math.max(0, S.overdriveT - dt);
  S.shake = Math.max(0, S.shake - dt);
  S.meteorFlash = Math.max(0, S.meteorFlash - dt * 2.8);

  if (S.waveActive && S.queue.length) {
    S.spawnT -= dt;
    if (S.spawnT <= 0) {
      const type = S.queue.shift();
      spawn(type);
      const cadence = Math.max(0.52, 1 - (S.wave - 1) * 0.017);
      S.spawnT = type === "boss" ? 1.65 : (type === "runner" ? 0.44 : 0.76) * cadence;
    }
  }

  const frozen = S.freezeT > 0;
  S.enemies.forEach((e) => {
    if (e.dead || S.over) return;
    if (e.burnT > 0) {
      e.hp -= e.burnDps * Math.min(dt, e.burnT) * (1 - (e.def.armor || 0));
      e.burnT -= dt;
      if (e.burnT <= 0) e.burnDps = 0;
      if (e.hp <= 0) { kill(e); return; }
    }
    e.flash = Math.max(0, e.flash - dt);
    if (e.slowT > 0) {
      e.slowT -= dt;
      if (e.slowT <= 0) e.slowF = 1;
    }
    if (!frozen) {
      e.dist += e.speed * e.slowF * dt;
      /* غبار العجلات */
      if (!e.def.flying && (e.def.boss || e.type === "armored" || e.type === "runner")) {
        e.dustT -= dt;
        if (e.dustT <= 0) {
          e.dustT = e.def.boss ? 0.25 : 0.38;
          S.parts.push({
            x: e.x + (Math.random() - 0.5) * 10,
            y: e.y + 8,
            vx: (Math.random() - 0.5) * 12,
            vy: -10 - Math.random() * 10,
            ttl: 0.36, max: 0.36, gravity: -15,
            color: e.def.boss ? "rgba(180,140,120,0.45)" : "rgba(180,165,140,0.32)",
            r: e.def.boss ? 4.2 : 2.6
          });
        }
      }
      if (e.def.healer) {
        const rate = (9 + S.wave * 1.6) * DIFFS[diffKey].hp;
        S.enemies.forEach((o) => {
          if (o !== e && !o.dead && o.hp < o.maxHp && Math.hypot(o.x - e.x, o.y - e.y) < 98) {
            o.hp = Math.min(o.maxHp, o.hp + rate * dt * (o.def.boss ? 0.35 : 1));
          }
        });
      }
    }
    const p = posAt(e.dist);
    e.x = p.x; e.y = p.y; e.ang = p.ang;
    e.heading ??= e.ang;
    const turn = e.ang - e.heading;
    e.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 14);
    if (e.dist >= pathLength - 6) leak(e);
  });
  S.enemies = S.enemies.filter((e) => !e.dead);

  if (S.over) return;
  const jammers = frozen ? [] : S.enemies.filter(e => e.def.jam);
  S.towers.forEach((t) => {
    t.recoil = Math.max(0, (t.recoil || 0) - dt * 5.8);
    if (t.type === "mine") return;
    const st = statsFor(t.type, t.lvl);
    t.jammed = jammers.some(e => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) < e.def.jam);
    t.cool -= dt * (S.overdriveT > 0 ? 2 : 1) * (t.jammed ? 0.5 : 1);
    const target = pickTarget(t, st);
    t.target = target;
    if (target) {
      const want = Math.atan2(target.y - (target.def.flying ? 18 : 0) - (t.y - 7), target.x - t.x);
      const diff = Math.atan2(Math.sin(want - t.ang), Math.cos(want - t.ang));
      t.ang += diff * Math.min(1, dt * 15);
      if (t.cool <= 0) {
        t.ang = want;
        fire(t, st, target);
        t.cool = 1 / st.rate;
      }
    }
  });

  S.projs = S.projs.filter((p) => {
    if (p.target && !p.target.dead) {
      p.tx = p.target.x;
      p.ty = p.target.y - (p.target.def.flying ? 18 : 0);
    }
    if (p.splash && Math.random() < 0.45) {
      S.parts.push({
        x: p.x, y: p.y, vx: (Math.random() - 0.5) * 18, vy: -18,
        ttl: 0.28, max: 0.28, gravity: -30, color: "rgba(180,180,180,0.45)", r: 3.2
      });
    }
    const dx = p.tx - p.x;
    const dy = p.ty - p.y;
    const dd = Math.hypot(dx, dy);
    const step = p.speed * dt;
    if (dd <= Math.max(step, 8)) {
      if (p.splash) {
        SND.boom();
        burst(p.tx, p.ty, "#fb923c", 20, 215);
        burst(p.tx, p.ty, "rgba(60,50,45,0.65)", 9, 80, -35);
        hooks.onDecal("scorch", p.tx, p.ty + 4, p.splash * 0.52);
        S.parts.push({ ring: true, x: p.tx, y: p.ty, r: 8, maxR: p.splash, ttl: 0.28, max: 0.28, color: "#ffb86b" });
        S.enemies.slice().forEach((e) => {
          if (!e.def.flying || p.type === "rockets") {
            const d2 = Math.hypot(e.x - p.tx, e.y - (e.def.flying ? 18 : 0) - p.ty);
            if (d2 <= p.splash + e.def.r) {
              damage(e, p.dmg * (d2 < p.splash * 0.45 ? 1 : 0.62), {});
            }
          }
        });
      } else if (p.target && !p.target.dead) {
        damage(p.target, p.dmg, { pierce: p.pierce, slow: p.slow });
        burst(p.tx, p.ty, p.color, 5, 95);
      }
      return false;
    }
    p.x += (dx / dd) * step;
    p.y += (dy / dd) * step;
    return true;
  });

  S.enemies = S.enemies.filter((e) => !e.dead);
  S.parts = S.parts.filter((p) => {
    p.ttl -= dt;
    if (p.ring) {
      p.r += (p.maxR - p.r) * dt * 14;
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity ?? 240) * dt;
      p.vx *= 1 - dt * 2;
    }
    return p.ttl > 0;
  });
  S.bolts = S.bolts.filter((b) => { b.ttl -= dt; return b.ttl > 0; });
  S.beams = S.beams.filter((b) => { b.ttl -= dt; return b.ttl > 0; });
  S.texts = S.texts.filter((t) => { t.ttl -= dt; t.y -= 36 * dt; return t.ttl > 0; });

  if (S.waveActive && !S.queue.length && !S.enemies.length && !S.over) endWave();
}
