import { TOWERS } from "./config.js?v=front1";
import { path, W } from "./maps.js?v=front1";
import { sprite } from "./textures.js?v=front1";

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}

function ring(ctx, x, y, r, color, width = 2) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
}

export function drawGates(ctx, now) {
  for (const enemy of [true, false]) {
    const x = enemy ? 44 : W - 44;
    const y = enemy ? path[0].y : path.at(-1).y;
    const color = enemy ? "#ff4338" : "#50eaff";
    ctx.save();
    ctx.translate(x, y);
    ellipse(ctx, 0, 7, 42, 29, "#130f0b55");
    ctx.shadowColor = "#0b0e0cb5"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 6;
    sprite(ctx, enemy ? 10 : 9, 0, -13, 95);
    ctx.shadowOffsetY = 0; ctx.shadowColor = color;
    ctx.globalAlpha = 0.76 + 0.24 * Math.cos(now / 290);
    for (const dy of [-24, 24]) {
      ctx.fillStyle = "#222724";
      ctx.fillRect(enemy ? 43 : -49, dy - 5, 6, 10);
      ctx.fillStyle = color;
      ctx.fillRect(enemy ? 44 : -48, dy - 4, 4, 7);
    }
    ctx.restore();
  }
}

export function drawTower(ctx, t, now, ghost = false, boost = false) {
  const d = TOWERS[t.type];
  ctx.save();
  ctx.translate(t.x, t.y);
  if (ghost) ctx.globalAlpha = 0.72;
  ellipse(ctx, 0, 14, 29, 15, "#11140e69");
  if (boost && !d.income) ring(ctx, 0, 0, 31 + Math.sin(now / 130), "#c481ff", 3);
  const side = Math.cos(t.ang) < 0 ? -1 : 1;
  const size = 62 + t.lvl * 2;
  ctx.save();
  ctx.scale(side, 1);
  // Keep the base upright in the illustrated three-quarter view.
  ctx.translate(-t.recoil * 3, -5 + t.recoil * 2);
  if (t.type === "lightning" || t.type === "mine") sprite(ctx, d.sprite, 0, 0, size);
  else {
    ctx.rotate(Math.sin(t.ang) * 0.13);
    sprite(ctx, d.sprite, 4, 0, size);
    if (t.recoil > 0.46 && t.type !== "flame") {
      ctx.globalAlpha = t.recoil;
      ctx.translate(34, -5);
      ctx.fillStyle = d.color;
      ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(16, 0); ctx.lineTo(0, 5); ctx.fill();
      ellipse(ctx, 2, 0, 5, 2, "#fffec9");
    }
  }
  ctx.restore();
  if (!ghost) {
    ctx.fillStyle = "#11191e";
    ctx.beginPath(); ctx.roundRect(-17, 21, 34, 8, 3); ctx.fill();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < t.lvl ? "#ffcf42" : "#4b5559";
      ctx.fillRect(-14.5 + i * 7.7, 23, 6, 4);
    }
  }
  if (t.jammed) {
    ring(ctx, 0, 0, 30, "#c15af3");
    ctx.fillStyle = "#ffbeff"; ctx.fillRect(-6, -34, 12, 4);
  }
  ctx.restore();
}

export function drawAura(ctx, e, now) {
  if (e.dead || !(e.def.jam || e.def.healer)) return;
  const rad = e.def.jam || 98;
  const color = e.def.jam ? "#b153ff" : "#40ff98";
  ctx.save();
  ellipse(ctx, e.x, e.y, rad, rad, color + "22");
  ctx.setLineDash([6, 7]); ctx.lineDashOffset = -now / 55;
  ring(ctx, e.x, e.y, rad, color + "bb");
  ctx.restore();
}

export function drawEnemy(ctx, e, now) {
  const d = e.def;
  const lift = d.flying ? 18 + Math.sin(now / 190 + e.wob) * 2 : 0;
  const size = d.r * 2.32;
  ctx.save(); ctx.translate(e.x, e.y);
  ellipse(ctx, 2, 5, d.r * 0.94, d.r * 0.57, d.flying ? "#14192344" : "#14151061");
  ctx.translate(0, -lift);
  ctx.save();
  ctx.rotate(e.heading ?? e.ang);
  sprite(ctx, d.sprite, 0, 0, size);
  if (e.type === "flyer") {
    ctx.translate(3,0); ctx.rotate(now / 38);
    ctx.fillStyle = "#a8c1cc85"; ctx.fillRect(-25, -1.5, 50, 3);
    ctx.fillRect(-1.5, -25, 3, 50);
  }
  if (e.type === "jet") {
    ellipse(ctx, -size * 0.48, 0, 7, 3, "#ff9132");
    ellipse(ctx, -size * 0.44, 0, 4, 2, "#ffef9b");
  }
  if (e.flash > 0) {
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = e.flash * 6;
    sprite(ctx, d.sprite, 0, 0, size);
  }
  ctx.restore();
  if (e.burnT > 0) for (let i = 0; i < 5; i++) {
    const dy = (now / 20 + i * 11) % 22;
    ellipse(ctx, Math.sin(i * 7.5) * d.r * 0.7, -dy, 4 - dy / 6, 7 - dy / 4, dy > 11 ? "#ffd03b" : "#ff6524dd");
  }
  if (e.slowT > 0) ring(ctx, 0, 0, d.r + 1, "#82efff");
  const bw = d.boss ? 72 : 33, bh = d.boss ? 7 : 4;
  const by = -d.r - 9;
  ctx.fillStyle = "#211918";
  ctx.fillRect(-bw / 2 - 1.5, by - 1.5, bw + 3, bh + 3);
  ctx.fillStyle = d.boss ? "#ff932c" : "#ff4947";
  ctx.fillRect(-bw / 2, by, bw * Math.max(0, e.hp / e.maxHp), bh);
  ctx.restore();
}

export function drawProjectile(ctx, p) {
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.ty - p.y, p.tx - p.x));
  ctx.fillStyle = p.color + "90"; ctx.fillRect(-19, -1.8, 18, 3.6);
  if (p.type === "rockets") {
    ctx.fillStyle = "#ff5525"; ctx.fillRect(-11, -4, 5, 8);
    ctx.fillStyle = "#e9dfcd"; ctx.fillRect(-8, -3, 11, 6);
    ellipse(ctx, 4, 0, 4, 3, "#df3325");
  } else if (p.type === "cannon") {
    ellipse(ctx, 0, 0, 6, 6, "#302827");
    ellipse(ctx, 1, -1, 4, 4, "#ffbd4b");
  } else {
    ellipse(ctx, 0, 0, 7, 3, p.color);
    ellipse(ctx, 1, 0, 4, 1.6, "#fffecc");
  }
  ctx.restore();
}

export function drawFlame(ctx, b) {
  ctx.save();
  ctx.translate(b.x1, b.y1);
  ctx.rotate(b.angle);
  ctx.globalAlpha = b.ttl / b.max;
  const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, b.len);
  glow.addColorStop(0, "#fff5a0"); glow.addColorStop(0.5, "#ff9c28cb");
  glow.addColorStop(1, "#fb401100");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, b.len, -0.55, 0.55); ctx.fill();
  ctx.restore();
}
