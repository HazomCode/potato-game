import { DPR, seeded } from "./config.js?v=front2";
import { W, H, center, map, path, segments } from "./maps.js?v=front2";
import { UNITS_DATA, BASE_DATA } from "./art-data.js?v=front2";

const cache = new Map();
function image(id) {
  if (!cache.has(id)) {
    const img = new Image();
    img.src = id === "units" ? UNITS_DATA : id === "base" ? BASE_DATA
      : new URL("../art/" + id + ".webp", import.meta.url);
    cache.set(id, img);
  }
  return cache.get(id);
}
const atlas = image("units");
if (typeof document !== "undefined") {
  document.documentElement.style.setProperty("--units-art", `url("${UNITS_DATA}")`);
}
export const loaded = img => img.complete && img.naturalWidth > 0;
export const mapImage = id => image(id);

// The shared sheet is a 4 × 6 grid of 200 px transparent sprites.
export function sprite(ctx, i, x, y, size) {
  if (loaded(atlas)) {
    ctx.drawImage(atlas, i % 4 * 200, Math.floor(i / 4) * 200, 200, 200,
      x - size / 2, y - size / 2, size, size);
  } else {
    ctx.fillStyle = i < 10 ? "#45cdff" : "#f65439";
    ctx.fillRect(x - size / 4, y - size / 4, size / 2, size / 2);
  }
}

function road(ctx, rnd) {
  const route = new Path2D();
  route.moveTo(path[0].x, path[0].y);
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1];
    route.arcTo(a.x, a.y, b.x, b.y, 27);
  }
  route.lineTo(path.at(-1).x, path.at(-1).y);
  const stroke = (size, paint, dash = []) => {
    ctx.lineWidth = size;
    ctx.strokeStyle = paint;
    ctx.setLineDash(dash);
    ctx.stroke(route);
  };
  ctx.save();
  ctx.lineJoin = "round";
  stroke(63, "#29170640");
  stroke(59, "#39251591");
  stroke(56, map.edge);
  stroke(49, "#443623");
  stroke(47, map.road);
  stroke(43, "#1e130e23");
  stroke(35, "#23170840");
  stroke(20, map.road);
  stroke(16, "#ebc89023");
  // Fixed grit, tyre impressions and stones along both shoulders.
  for (const s of segments) {
    ctx.save();
    ctx.translate(s.a.x, s.a.y);
    ctx.rotate(s.ang);
    for (let i = 0; i < s.len * 2.3; i++) {
      const x = rnd() * s.len, y = rnd() * 46 - 23;
      ctx.fillStyle = rnd() < 0.5 ? "#251b0d32" : "#fff3bf30";
      ctx.fillRect(x, y, rnd() * 3.7, rnd() * 2);
    }
    for (const sign of [-1, 1]) {
      for (let i = 32; i < s.len - 30; i += 5) {
        ctx.fillStyle = "#251b0e26";
        ctx.fillRect(i, sign * 14 - 3, 2, 6);
        if (rnd() > 0.46) continue;
        const y = sign * (28 + rnd() * 6), size = 1 + rnd() * 2.2;
        ctx.fillStyle = "#24170668";
        ctx.beginPath(); ctx.ellipse(i, y + 1.1, size * 1.3, size, 0, 0, 7); ctx.fill();
        ctx.fillStyle = rnd() > 0.5 ? map.edge : map.road;
        ctx.beginPath(); ctx.ellipse(i, y, size, size * 0.8, 0, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }
  stroke(2, "#fff1bb90", [12, 14]);
  ctx.setLineDash([]);
  for (const [i, s] of segments.entries()) {
    if (s.len < 99) continue;
    ctx.save();
    ctx.translate((s.a.x + s.b.x) / 2, (s.a.y + s.b.y) / 2);
    ctx.rotate(s.ang);
    ctx.lineJoin = "miter";
    for (const x of [-7, 2]) {
      ctx.beginPath();
      ctx.moveTo(x - 3, -8); ctx.lineTo(x + 4, 0); ctx.lineTo(x - 3, 8);
      ctx.strokeStyle = "#30241999"; ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = i === 0 ? "#fff3ad" : "#fff0bcdf"; ctx.lineWidth = 3.3; ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function octagon(ctx, r, fill, y = 0, cut = 8) {
  ctx.beginPath();
  ctx.moveTo(-r + cut, y - r);
  ctx.lineTo(r - cut, y - r); ctx.lineTo(r, y - r + cut);
  ctx.lineTo(r, y + r - cut); ctx.lineTo(r - cut, y + r);
  ctx.lineTo(-r + cut, y + r); ctx.lineTo(-r, y + r - cut);
  ctx.lineTo(-r, y - r + cut); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}

function platform(ctx, pad) {
  const { x, y } = center(pad);
  ctx.save(); ctx.translate(x, y);
  ctx.shadowColor = "#1515058c"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
  octagon(ctx, 20, "#322e24", 3);
  ctx.shadowColor = "transparent";
  octagon(ctx, 20, "#423e36");
  octagon(ctx, 18.5, "#e1d9b9", -1);
  octagon(ctx, 18.5, "#aaa38d");
  octagon(ctx, 15.3, "#504d40");
  octagon(ctx, 14.1, "#807b69", 1);
  for (const dx of [-14,14]) for (const dy of [-11,11]) {
    ctx.fillStyle = "#403e32"; ctx.fillRect(dx - 1, dy - 1, 2, 2);
  }
  ctx.beginPath(); ctx.moveTo(-7,0); ctx.lineTo(7,0); ctx.moveTo(0,-7); ctx.lineTo(0,7);
  ctx.lineCap = "round"; ctx.strokeStyle = "#4a493b"; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = "#fffde5"; ctx.lineWidth = 3.8; ctx.stroke();
  ctx.restore();
}

export function buildTerrainCanvas() {
  const cv = document.createElement("canvas");
  cv.width = W * DPR; cv.height = H * DPR;
  const ctx = cv.getContext("2d");
  ctx.scale(DPR, DPR);
  const bg = image(map.id);
  if (loaded(bg)) ctx.drawImage(bg, 0, 0, W, H);
  else { ctx.fillStyle = "#638353"; ctx.fillRect(0, 0, W, H); }
  const vignette = ctx.createRadialGradient(W / 2, H / 2, 180, W / 2, H / 2, W * 0.61);
  vignette.addColorStop(0, "#08150900"); vignette.addColorStop(1, "#03131c5c");
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
  road(ctx, seeded(7));
  map.pads.forEach(pad => platform(ctx, pad));
  for (const box of map.crates) {
    const { x, y } = center(box);
    ctx.save(); ctx.shadowColor = "#0009"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 3;
    sprite(ctx, 11, x, y, 54);
    ctx.restore();
  }
  return cv;
}

export function terrainKey() {
  return map.id + Number(loaded(image(map.id))) + Number(loaded(atlas));
}
