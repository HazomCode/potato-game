import {
  COLS, ROWS, DIFFS, TOWERS, LVL_DMG, LVL_RANGE, LVL_RATE, LVL_INCOME,
  UPGRADE_MULT, PATH_CELLS, DECOR_SET, waveComp
} from "./config.js";

const SAVE_KEY = "sadeem_td_best_v2";

export let S = null;
export let diffKey = "normal";

export function setDiffKey(dk) {
  if (DIFFS[dk]) diffKey = dk;
}

export function loadBest() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : { score: 0, wave: 0, diff: "" };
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
  return S;
}

export function towerAt(c, r) {
  for (let i = 0; i < S.towers.length; i++) {
    if (S.towers[i].c === c && S.towers[i].r === r) return S.towers[i];
  }
  return null;
}

export function canBuild(c, r) {
  return (
    c >= 0 && c < COLS &&
    r >= 0 && r < ROWS &&
    !PATH_CELLS[`${c},${r}`] &&
    !DECOR_SET[`${c},${r}`] &&
    !towerAt(c, r)
  );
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
