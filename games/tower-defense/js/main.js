import { TOWERS, TOWER_KEYS } from "./config.js?v=front1";
import { W, H, CELL, MAPS, map, SECTOR_WAVES } from "./maps.js?v=front1";
import { S, diffKey, createState, towerAt, buildTower, place, savePlan, restorePlan } from "./state.js?v=front1";
import { audio, SND, isSoundOn, setSoundOn } from "./audio.js?v=front1";
import { Renderer } from "./renderer.js?v=front1";
import { mapImage } from "./textures.js?v=front1";
import { bindEngineHooks, startWave, update, burst } from "./engine.js?v=front1";
import { $, banner, initUI, refreshAll, refreshHUD, refreshDock, showOverlay, selectWeapon } from "./ui.js?v=front1";

const cv = $("game");
const renderer = new Renderer(cv);

function reset(dk, resume = false) {
  const speed = S?.speed || 1;
  $("banner").classList.remove("show");
  if (!resume || !restorePlan()) {
    createState(dk, speed);
    savePlan();
  } else if (S.wave && !(S.won && !S.endless)) {
    banner("رجعنا لآخر حفظ · الموجة " + (S.wave + 1));
  }
  $("overlay").close();
  renderer.clearDecals();
  refreshAll();
  if (S.won && !S.endless) showOverlay(true, reset);
}

bindEngineHooks({
  banner, refreshAll, refreshHUD, refreshDock,
  showOverlay: won => showOverlay(won, reset),
  onDecal: (...args) => renderer.stampDecal(...args)
});

// Make the hit target larger than the steel pad on touch screens.
function platform(ev) {
  const box = cv.getBoundingClientRect();
  const x = (ev.clientX - box.left) / box.width * W;
  const y = (ev.clientY - box.top) / box.height * H;
  let best = null, distance = ev.pointerType === "touch" ? 41 : 32;
  for (const [c, r] of map.pads) {
    const d = Math.hypot(x - (c + 0.5) * CELL, y - (r + 0.5) * CELL);
    if (d < distance) { best = { c, r }; distance = d; }
  }
  return best;
}

cv.addEventListener("pointermove", ev => {
  if (ev.pointerType !== "mouse") return;
  S.hover = platform(ev);
  cv.style.cursor = S.hover ? "pointer" : "default";
});
cv.addEventListener("pointerleave", () => { S.hover = null; });
cv.addEventListener("pointerdown", ev => {
  if (!ev.isPrimary || ev.button !== 0 || S.over) return;
  audio();
  const pad = platform(ev);
  if (!pad) {
    if (S.selected) selectWeapon(S.shop);
    else banner("ابني على المنصات اللي عليها علامة +", 1300);
    return;
  }
  const { c, r } = pad;
  const existing = towerAt(c, r);
  S.hover = null;
  if (existing && !S.moving) {
    S.selected = S.selected === existing ? null : existing;
    S.moving = false;
    refreshAll();
    return;
  }
  if (S.moving && S.selected && !S.waveActive) {
    if (existing) place(existing, S.selected.c, S.selected.r);
    place(S.selected, c, r);
    S.moving = false;
    SND.build();
  } else if (S.selected) {
    selectWeapon(S.shop);
    return;
  } else {
    const t = buildTower(S.shop, c, r);
    if (!t) {
      banner("محتاج " + (TOWERS[S.shop].cost - S.gold) + " ذهب كمان");
      SND.error();
      return;
    }
    SND.build();
    burst(t.x, t.y, TOWERS[t.type].color, 16);
  }
  savePlan();
  refreshAll();
});

$("startBtn").onclick = () => {
  audio();
  if (S.paused) { $("pauseBtn").click(); return; }
  if (!S.waveActive && S.wave % SECTOR_WAVES === SECTOR_WAVES - 1) mapImage(MAPS[(S.sector + 1) % MAPS.length].id);
  startWave();
};
$("speedBtn").onclick = () => {
  S.speed = S.speed % 3 + 1;
  savePlan(); refreshHUD();
};
$("pauseBtn").onclick = $("pausedTag").onclick = () => {
  S.paused = !S.paused;
  refreshAll();
};
$("soundBtn").onclick = () => {
  setSoundOn(!isSoundOn());
  try { localStorage.setItem("frontline_sound", String(isSoundOn())); } catch {}
  if (isSoundOn()) { audio(); SND.coin(); }
  refreshAll();
};

document.addEventListener("keydown", ev => {
  if (ev.repeat || ev.altKey || ev.ctrlKey || ev.metaKey || $("modal").open || $("overlay").open) return;
  if (ev.key >= "1" && ev.key <= "9") selectWeapon(TOWER_KEYS[Number(ev.key) - 1]);
  else if (ev.code === "Space") { ev.preventDefault(); $("startBtn").click(); }
  else if (ev.code === "KeyP") $("pauseBtn").click();
  else if (ev.code === "KeyF") $("speedBtn").click();
  else if (ev.key === "Escape") selectWeapon(S.shop);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && S.waveActive && !S.paused) $("pauseBtn").click();
});

try { setSoundOn(localStorage.getItem("frontline_sound") !== "false"); } catch {}
initUI(reset);
reset("normal", true);

let last = performance.now(), uiTime = 0, lastDraw = 0;
function frame(now) {
  const dt = Math.min(0.075, (now - last) / 1000);
  last = now;
  if (!$("modal").open && !$("overlay").open) {
    let scaled = dt * S.speed;
    while (scaled > 0) {
      const step = Math.min(1 / 40, scaled);
      update(step);
      scaled -= step;
    }
    if ((S.waveActive && !S.paused) || now - lastDraw >= 40) {
      renderer.draw(now, Math.min(0.08, (now - lastDraw) / 1000));
      lastDraw = now;
    }
    uiTime += dt;
    if (uiTime > 0.14) {
      uiTime = 0;
      refreshHUD();
      refreshDock();
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
