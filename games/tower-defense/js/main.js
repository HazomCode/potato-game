import { W, H, CELL, COLS, ROWS, TOWERS, TOWER_KEYS } from "./config.js";
import { S, diffKey, createState, canBuild, towerAt, upgradeCost } from "./state.js";
import { audio, SND, isSoundOn, setSoundOn } from "./audio.js";
import { Renderer } from "./renderer.js";
import { bindEngineHooks, startWave, update, burst } from "./engine.js";
import {
  banner, buildDock, refreshAll, refreshHUD, refreshDock,
  showOverlay, buildGuides, renderBestiaryPreviews,
  openModal, closeModal, setModalTab, buildDifficultyRow
} from "./ui.js";

const $ = (id) => document.getElementById(id);
const cv = $("game");
const renderer = new Renderer(cv);

function reset(dk) {
  createState(dk, S ? S.speed : 1);
  renderer.clearDecals();
  $("overlay").className = "";
  $("pausedTag").style.display = "none";
  $("pauseBtn").textContent = "⏸";
  refreshAll();
}

bindEngineHooks({
  banner,
  refreshAll,
  refreshHUD,
  refreshDock,
  showOverlay: (won) => showOverlay(won, reset),
  onDecal: (kind, x, y, size) => renderer.stampDecal(kind, x, y, size)
});

/* ---- إدخال الخريطة (ماوس ولمس) ---- */
function cellFromEvent(ev) {
  const r = cv.getBoundingClientRect();
  const x = ((ev.clientX - r.left) / r.width) * W;
  const y = ((ev.clientY - r.top) / r.height) * H;
  const c = Math.floor(x / CELL);
  const row = Math.floor(y / CELL);
  return c >= 0 && c < COLS && row >= 0 && row < ROWS ? { c, r: row } : null;
}

cv.addEventListener("pointermove", (ev) => {
  if (ev.pointerType === "mouse") S.hover = cellFromEvent(ev);
});
cv.addEventListener("pointerleave", () => { S.hover = null; });

cv.addEventListener("pointerdown", (ev) => {
  audio();
  if (S.over) return;
  const cell = cellFromEvent(ev);
  if (!cell) return;

  const existing = towerAt(cell.c, cell.r);
  if (existing) {
    S.selected = existing;
    S.hover = null;
    refreshAll();
    return;
  }

  if (!canBuild(cell.c, cell.r)) {
    if (S.selected) {
      S.selected = null;
      refreshAll();
    } else {
      banner("مينفعش تبني هنا!");
      SND.error();
    }
    return;
  }

  const d = TOWERS[S.shop];
  if (S.gold < d.cost) {
    banner(`الذهب مش كفاية لـ ${d.name}`);
    SND.error();
    return;
  }

  S.gold -= d.cost;
  const t = {
    type: S.shop, c: cell.c, r: cell.r,
    x: (cell.c + 0.5) * CELL, y: (cell.r + 0.5) * CELL,
    lvl: 1, cool: 0, ang: -Math.PI / 2, mode: "first",
    invested: d.cost, recoil: 0, target: null
  };
  S.towers.push(t);
  S.selected = t;
  SND.build();
  burst(t.x, t.y + 4, d.color, 18, 130);
  refreshAll();
});

/* ---- أزرار التحكم والنوافذ ---- */
$("startBtn").onclick = () => { audio(); startWave(); };
$("speedBtn").onclick = function () {
  S.speed = (S.speed % 3) + 1;
  this.textContent = `${S.speed}×`;
};
$("pauseBtn").onclick = function () {
  if (S.over) return;
  S.paused = !S.paused;
  $("pausedTag").style.display = S.paused ? "block" : "none";
  this.textContent = S.paused ? "▶" : "⏸";
};
$("soundBtn").onclick = function () {
  const next = !isSoundOn();
  setSoundOn(next);
  this.textContent = next ? "🔊" : "🔇";
  this.classList.toggle("on", next);
  if (next) { audio(); SND.coin(); }
};
$("infoBtn").onclick = () => openModal("settings");
$("bestiaryBtn").onclick = () => openModal("bestiary");
$("modalX").onclick = () => closeModal();
$("modalClose").onclick = () => closeModal();
$("restartBtn").onclick = () => { closeModal(); reset(diffKey); };
$("modal").addEventListener("pointerdown", (ev) => {
  if (ev.target === $("modal")) closeModal();
});
$("modal").querySelectorAll(".tab-btn").forEach((b) => {
  b.onclick = () => setModalTab(b.dataset.tab);
});

/* ---- اختصارات الكيبورد ---- */
document.addEventListener("keydown", (ev) => {
  if (ev.key >= "1" && ev.key <= "6") {
    S.shop = TOWER_KEYS[Number(ev.key) - 1];
    S.selected = null;
    refreshAll();
  } else if (ev.code === "Space") {
    ev.preventDefault();
    audio();
    startWave();
  } else if (ev.key === "p" || ev.key === "P" || ev.key === "ح") {
    $("pauseBtn").click();
  } else if (ev.key === "f" || ev.key === "F" || ev.key === "ب") {
    $("speedBtn").click();
  } else if (ev.key === "Escape") {
    S.selected = null;
    closeModal();
    refreshAll();
  }
});

/* ---- التشغيل ---- */
buildDock(refreshAll);
buildGuides();
reset("normal");
buildDifficultyRow(reset);

let last = performance.now();
let uiT = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  let scaled = dt * S.speed;
  while (scaled > 0) {
    const step = Math.min(0.033, scaled);
    update(step);
    scaled -= step;
  }

  renderer.draw(now, dt);
  renderBestiaryPreviews(now);

  uiT += dt;
  if (uiT > 0.2) {
    uiT = 0;
    refreshHUD();
    refreshDock();
    const ub = $("upBtn");
    if (ub && S.selected) {
      ub.disabled = S.gold < (upgradeCost(S.selected) || Infinity);
    }
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
