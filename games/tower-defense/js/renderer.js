import { W, H, CELL, DPR, TOWERS, seeded } from "./config.js";
import { S, canBuild, statsFor, towerAt } from "./state.js";
import { buildTerrainCanvas } from "./textures.js";
import { drawPortal, drawCitadel, drawTower, drawEnemy, drawProjectile } from "./entities.js";

function rr(ctx, x, y, w, h, rad) {
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.terrain = buildTerrainCanvas();

    this.decalCv = document.createElement("canvas");
    this.decalCv.width = W * DPR;
    this.decalCv.height = H * DPR;
    this.dctx = this.decalCv.getContext("2d");
    this.dctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    const rnd = seeded(901);
    this.motes = [];
    for (let i = 0; i < 36; i++) {
      this.motes.push({
        x: rnd() * W,
        y: rnd() * H,
        vx: (rnd() - 0.5) * 14,
        vy: -4 - rnd() * 10,
        r: 1 + rnd() * 2,
        a: 0.14 + rnd() * 0.35,
        hue: rnd() > 0.45 ? "125,235,215" : "250,210,120"
      });
    }
  }

  clearDecals() {
    this.dctx.save();
    this.dctx.setTransform(1, 0, 0, 1, 0, 0);
    this.dctx.clearRect(0, 0, this.decalCv.width, this.decalCv.height);
    this.dctx.restore();
    this.dctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  stampDecal(kind, x, y, size = 24) {
    const c = this.dctx;
    c.save();
    if (kind === "scorch") {
      const g = c.createRadialGradient(x, y, 2, x, y, size);
      g.addColorStop(0, "rgba(12,10,9,0.52)");
      g.addColorStop(0.55, "rgba(40,26,18,0.28)");
      g.addColorStop(1, "rgba(20,14,10,0)");
      c.fillStyle = g;
      c.beginPath(); c.ellipse(x, y, size, size * 0.8, Math.random() * 3, 0, Math.PI * 2); c.fill();
    } else if (kind === "boss") {
      const g = c.createRadialGradient(x, y, 4, x, y, size);
      g.addColorStop(0, "rgba(185,28,28,0.34)");
      g.addColorStop(0.45, "rgba(15,10,9,0.58)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.beginPath(); c.arc(x, y, size, 0, Math.PI * 2); c.fill();
    } else if (kind === "ichor") {
      c.fillStyle = "rgba(35,16,18,0.22)";
      c.beginPath(); c.ellipse(x, y, size * 0.6, size * 0.45, Math.random() * 3, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  draw(now, dt = 0.016) {
    const ctx = this.ctx;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    if (S.shake > 0) {
      const m = S.shake * 14;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }

    /* 1. الخريطة المخبوزة مسبقًا + آثار الانفجارات الدائمة */
    ctx.drawImage(this.terrain, 0, 0, W, H);
    ctx.drawImage(this.decalCv, 0, 0, W, H);

    /* 2. بوابة الوحوش وبلّورة القلعة */
    drawPortal(ctx, now);
    drawCitadel(ctx, now);

    /* 3. شبح معاينة البناء */
    if (S.hover && !S.over) {
      const { c, r } = S.hover;
      const x = (c + 0.5) * CELL;
      const y = (r + 0.5) * CELL;
      if (!towerAt(c, r)) {
        const ok = canBuild(c, r) && S.gold >= TOWERS[S.shop].cost;
        const st = statsFor(S.shop, 1);
        if (st.range) {
          ctx.fillStyle = ok ? "rgba(45,212,191,0.10)" : "rgba(251,113,133,0.10)";
          ctx.strokeStyle = ok ? "rgba(45,212,191,0.68)" : "rgba(251,113,133,0.68)";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.arc(x, y, st.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.fillStyle = ok ? "rgba(250,204,21,0.18)" : "rgba(251,113,133,0.24)";
        rr(ctx, c * CELL + 3, r * CELL + 3, CELL - 6, CELL - 6, 9);
        ctx.fill();
        if (canBuild(c, r)) {
          drawTower(ctx, { type: S.shop, c, r, x, y, lvl: 1, ang: -Math.PI / 2, recoil: 0 }, now, true, false);
        }
      }
    }

    /* 4. تحديد البرج المختار */
    if (S.selected) {
      const sst = statsFor(S.selected.type, S.selected.lvl);
      if (sst.range) {
        ctx.fillStyle = "rgba(250,204,21,0.08)";
        ctx.strokeStyle = "rgba(250,204,21,0.78)";
        ctx.lineWidth = 1.9;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = -now / 42;
        ctx.beginPath(); ctx.arc(S.selected.x, S.selected.y, sst.range, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2.2;
      rr(ctx, S.selected.c * CELL + 3, S.selected.r * CELL + 3, CELL - 6, CELL - 6, 9);
      ctx.stroke();
    }

    /* 5. ترتيب العمق (Y-sorting) للأبراج والأعداء */
    const frozen = S.freezeT > 0;
    const drawables = [];
    S.towers.forEach((t) => {
      drawables.push({ y: t.y, f: () => drawTower(ctx, t, now, false, S.overdriveT > 0) });
    });
    S.enemies.forEach((e) => {
      drawables.push({ y: e.y + (e.def.flying ? 120 : 0), f: () => drawEnemy(ctx, e, now, { frozen }) });
    });
    drawables.sort((a, b) => a.y - b.y);
    for (let i = 0; i < drawables.length; i++) drawables[i].f();

    /* 6. أشعة القناص + صواعق البرق المتفرعة */
    S.beams.forEach((b) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, b.ttl / b.max);
      ctx.strokeStyle = "rgba(250,204,21,0.45)";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.strokeStyle = "#fefce8";
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.restore();
    });

    S.bolts.forEach((b) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, b.ttl / 0.11);
      const mx = (b.x1 + b.x2) / 2 + (Math.random() - 0.5) * 18;
      const my = (b.y1 + b.y2) / 2 + (Math.random() - 0.5) * 18;
      ctx.strokeStyle = "rgba(167,139,250,0.65)";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(mx, my); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.strokeStyle = "#f5f3ff";
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(mx, my); ctx.lineTo(b.x2, b.y2); ctx.stroke();
      ctx.restore();
    });

    /* 7. المقذوفات والجسيمات */
    for (let i = 0; i < S.projs.length; i++) drawProjectile(ctx, S.projs[i]);

    S.parts.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.ttl / p.max);
      if (p.ring) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });

    /* 8. غبار/يراع جوي متطاير لإحساس العمق */
    if (!S.paused) {
      this.motes.forEach((m) => {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -10) { m.y = H + 8; m.x = Math.random() * W; }
        if (m.x < -10) m.x = W + 8;
        if (m.x > W + 10) m.x = -8;
      });
    }
    this.motes.forEach((m) => {
      const a = m.a * (0.65 + 0.35 * Math.sin(now / 700 + m.x));
      ctx.fillStyle = `rgba(${m.hue},${a.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
    });

    /* 9. أرقام الذهب العائمة */
    ctx.font = "800 15px Changa, Tajawal, sans-serif";
    ctx.textAlign = "center";
    S.texts.forEach((t) => {
      ctx.globalAlpha = Math.min(1, t.ttl / 0.35);
      ctx.fillStyle = "rgba(6,9,18,0.85)";
      ctx.fillText(t.txt, t.x + 1, t.y + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.txt, t.x, t.y);
    });
    ctx.globalAlpha = 1;

    /* 10. تأثيرات القدرات والسينمائية */
    if (frozen) {
      ctx.fillStyle = "rgba(125,211,252,0.14)";
      ctx.fillRect(0, 0, W, H);
    }
    if (S.meteorFlash > 0) {
      ctx.fillStyle = `rgba(255,180,100,${(S.meteorFlash * 0.4).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
