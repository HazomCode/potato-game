import {
  DIFFS, TOWERS, LVL_DMG, LVL_RANGE, LVL_RATE, LVL_INCOME,
  UPGRADE_MULT, waveComp
} from "./config.js?v=front1";

import { map, center, setMap, sectorFor, TOTAL_WAVES } from "./maps.js?v=front1";

const CHECKPOINT = "frontline_td_checkpoint_v1";
const SAVE_KEY = "sadeem_td_best_v2";

export let S = null;
export let diffKey = "normal";

export function loadBest() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return (raw && JSON.parse(raw)) || { score: 0, wave: 0, diff: "" };
  } catch (_) {
    return { score: 0, wave: 0, diff: "" };
  }
}

export function maybeSaveBest() {
  const best = loadBest();
  if (S.score > (best.score || 0) || S.wave > (best.wave || 0)) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        score: Math.max(S.score, best.score || 0),
        wave: Math.max(S.wave, best.wave || 0),
        diff: S.score >= (best.score || 0) ? DIFFS[diffKey].name : best.diff
      }));
    } catch (_) {}
  }
}

export function createState(dk, prevSpeed = 1) {
  if (dk && DIFFS[dk]) diffKey = dk;
  const d = DIFFS[diffKey];
  S = {
    gold: d.gold,
    sector: 0, moving: false,
    lives: d.lives,
    wave: 0,
    score: 0,
    time: 0,
    towers: [],
    enemies: [],
    projs: [],
    parts: [],
    bolts: [],
    beams: [],
    texts: [],
    queue: [],
    spawnT: 0,
    waveActive: false,
    paused: false,
    speed: prevSpeed,
    over: false,
    won: false,
    endless: false,
    leaksThisWave: 0,
    freezeT: 0,
    overdriveT: 0,
    shake: 0,
    meteorFlash: 0,
    cooldowns: { meteor: 0, freeze: 0, overdrive: 0 },
    shop: "archer",
    selected: null,
    hover: null,
    stats: { kills: 0, leaked: 0, earned: 0, interest: 0, bosses: 0, perfect: 0 }
  };
  setMap(0);
  // Start with a working defence. Both guns count towards the starting budget.
  buildTower("archer", 5, 4);
  buildTower("cannon", 9, 3);
  return S;
}

export function towerAt(c, r) {
  for (let i = 0; i < S.towers.length; i++) {
    if (S.towers[i].c === c && S.towers[i].r === r) return S.towers[i];
  }
  return null;
}

export function canBuild(c, r) {
  return map.pads.some(([x, y]) => c === x && r === y) && !towerAt(c, r);
}

export function place(t, c, r) {
  Object.assign(t, { c, r, ...center([c, r]), target: null, jammed: false, recoil: 0 });
}

export function buildTower(type, c, r) {
  const cost = TOWERS[type].cost;
  if (cost > S.gold || !canBuild(c, r)) return;
  const t = { type, lvl: 1, cool: 0, ang: Math.PI, mode: "first", invested: cost };
  place(t, c, r);
  S.towers.push(t);
  S.gold -= cost;
  return t;
}

// Reserve matching coordinates first, then move displaced towers to the nearest free platform.
export function redeploy(index) {
  S.sector = index;
  setMap(index);
  S.selected = S.hover = null;
  S.moving = false;
  S.projs = []; S.parts = []; S.bolts = []; S.beams = []; S.texts = [];
  const available = map.pads.filter(([c, r]) => !towerAt(c, r));
  for (const t of S.towers) {
    if (map.pads.some(([c, r]) => t.c === c && t.r === r)) {
      place(t, t.c, t.r);
      continue;
    }
    const distance = ([c, r]) => (t.c - c) ** 2 + (t.r - r) ** 2;
    available.sort((a, b) => distance(a) - distance(b));
    place(t, ...available.shift());
  }
}

// Persist only the planning phase. Refreshing during combat retries that wave.
export function savePlan() {
  if (S.waveActive || S.over) return;
  const { gold, lives, wave, score, stats, cooldowns, endless, speed } = S;
  const towers = S.towers.map(({ type, c, r, lvl, mode, invested }) =>
    ({ type, c, r, lvl, mode, invested }));
  try {
    localStorage.setItem(CHECKPOINT, JSON.stringify({
      diffKey, gold, lives, wave, score, stats, cooldowns, endless, speed, towers
    }));
  } catch {}
}

export function restorePlan() {
  try {
    const p = JSON.parse(localStorage.getItem(CHECKPOINT));
    if (!p || !Object.hasOwn(DIFFS, p.diffKey) || !Number.isInteger(p.wave) || p.wave < 0 ||
        p.wave > 10000 || p.lives < 1 || !Number.isFinite(p.gold) || ![1, 2, 3].includes(p.speed) ||
        !p.stats || !p.cooldowns || !Array.isArray(p.towers)) return false;
    createState(p.diffKey, p.speed);
    S.towers = [];
    S.won = p.wave >= TOTAL_WAVES;
    S.sector = sectorFor(S.won && !p.endless ? TOTAL_WAVES : p.wave + 1);
    setMap(S.sector);
    for (const key of ["gold", "lives", "wave", "score", "stats", "cooldowns", "endless"]) S[key] = p[key];
    for (const { type, c, r, lvl, mode, invested } of p.towers) {
      if (!Object.hasOwn(TOWERS, type) || !canBuild(c, r) || ![1, 2, 3, 4].includes(lvl) ||
          !Number.isFinite(invested) || !["first", "strong", "close"].includes(mode)) return false;
      const t = { type, lvl, mode, invested, ang: Math.PI, cool: 0 };
      place(t, c, r);
      S.towers.push(t);
    }
    return true;
  } catch { return false; }
}

export function statsFor(type, lvl) {
  const d = TOWERS[type];
  const i = lvl - 1;
  return {
    dmg: Math.round(d.dmg * LVL_DMG[i]),
    range: d.range ? d.range + LVL_RANGE[i] : 0,
    rate: +(d.rate * LVL_RATE[i]).toFixed(2),
    splash: d.splash ? d.splash + i * 12 : 0,
    chain: d.chain ? d.chain + i : 0,
    slow: type === "frost" ? Math.min(0.68, 0.45 + i * 0.07) : 0,
    income: d.income ? LVL_INCOME[i] : 0
  };
}

export function upgradeCost(t) {
  if (t.lvl >= 4) return null;
  return Math.round((TOWERS[t.type].cost * UPGRADE_MULT[t.lvl]) / 5) * 5;
}

export function interestNow() {
  return Math.min(60 + (S.wave + 1) * 4, Math.floor(S.gold * DIFFS[diffKey].interest));
}

export function nextWavePreview() {
  const list = waveComp(S.wave + 1);
  const counts = {};
  list.forEach((k) => { counts[k] = (counts[k] || 0) + 1; });
  return Object.entries(counts);
}

export function fmt(n) {
  return Math.round(n).toLocaleString("en-US");
}
