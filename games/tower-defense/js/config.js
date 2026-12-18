export const W = 960;
export const H = 600;
export const CELL = 60;
export const COLS = 16;
export const ROWS = 10;
export const TOTAL_WAVES = 30;
export const DPR = 2;

export const DIFFS = {
  easy:      { name: "سهل",   gold: 330, lives: 25, hp: 0.75, reward: 1.15, interest: 0.12 },
  normal:    { name: "متوسط", gold: 270, lives: 20, hp: 1.00, reward: 1.00, interest: 0.10 },
  hard:      { name: "صعب",   gold: 230, lives: 15, hp: 1.35, reward: 0.92, interest: 0.08 },
  nightmare: { name: "كابوس", gold: 215, lives: 10, hp: 1.60, reward: 0.86, interest: 0.06 }
};

export const ICONS = {
  archer:    '<path d="M12 21V5M12 5L6.5 10.5M12 5l5.5 5.5M7 21l5-3 5 3" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  frost:     '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5" fill="none" stroke="COLOR" stroke-width="2" stroke-linecap="round"/>',
  cannon:    '<circle cx="9" cy="15" r="5.5" fill="none" stroke="COLOR" stroke-width="2.2"/><path d="M12.5 11.5L20 4M16.5 3.5l4 4" fill="none" stroke="COLOR" stroke-width="2.6" stroke-linecap="round"/>',
  lightning: '<path d="M13.5 2.5L5 13.5h5.5L9 21.5l9-11.5h-5.8z" fill="COLOR"/>',
  sniper:    '<circle cx="12" cy="12" r="7.5" fill="none" stroke="COLOR" stroke-width="2"/><circle cx="12" cy="12" r="1.8" fill="COLOR"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="COLOR" stroke-width="2" stroke-linecap="round"/>',
  mine:      '<path d="M12 3l6.5 6L12 21 5.5 9z" fill="none" stroke="COLOR" stroke-width="2" stroke-linejoin="round"/><path d="M5.5 9h13M12 3L9.5 9 12 21l2.5-12z" fill="none" stroke="COLOR" stroke-width="1.4" stroke-linejoin="round"/>',
  meteor:    '<circle cx="8" cy="16" r="4.5" fill="COLOR"/><path d="M11 12.5L20 4M8.5 10L15 3.5M13 15l7.5-5" stroke="COLOR" stroke-width="2.2" stroke-linecap="round"/>',
  freeze:    '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="12" r="2.6" fill="COLOR"/>',
  overdrive: '<path d="M5 19a9 9 0 1 1 14 0" fill="none" stroke="COLOR" stroke-width="2.2" stroke-linecap="round"/><path d="M12 15l5-6" stroke="COLOR" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="15" r="2" fill="COLOR"/>'
};

export function icon(key, color) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[key].replaceAll("COLOR", color)}</svg>`;
}

export const TOWERS = {
  archer: {
    name: "رامي الشهب", short: "رامي", cost: 50, dmg: 11, range: 152, rate: 2.2,
    color: "#3dd6c6", dark: "#0e2d2b", air: true,
    special: "سريع ورخيص، وبيصيب الطيّارين. عمود أي دفاع."
  },
  frost: {
    name: "برج الصقيع", short: "صقيع", cost: 70, dmg: 5, range: 132, rate: 1.6,
    color: "#7dd3fc", dark: "#10283c", air: true,
    special: "بيبطّئ اللي بيصيبه 45٪. حطه قبل مدافعك على طول."
  },
  cannon: {
    name: "مدفع الرعد", short: "مدفع", cost: 100, dmg: 42, range: 144, rate: 0.55,
    color: "#ffb86b", dark: "#3a220c", air: false, splash: 72,
    special: "انفجار بيضرب كل اللي في المنطقة. أرضي بس، مبيشوفش الطيّارين."
  },
  lightning: {
    name: "ملف البرق", short: "برق", cost: 130, dmg: 20, range: 156, rate: 0.95,
    color: "#a78bfa", dark: "#24194a", air: true, chain: 3,
    special: "البرقة بتنط من وحش للتاني لحد 3 أهداف."
  },
  sniper: {
    name: "قنّاص القمر", short: "قنّاص", cost: 150, dmg: 112, range: 292, rate: 0.4,
    color: "#f2c14e", dark: "#382a08", air: true, pierce: true,
    special: "مدى خريطة بحالها، وطلقاته بتخترق الدروع تمامًا."
  },
  mine: {
    name: "مذبح الندى", short: "مذبح", cost: 90, dmg: 0, range: 0, rate: 0,
    color: "#4ade80", dark: "#0c2d1b", air: false, income: 18,
    special: "مبيضربش خالص — بيطلّع 18 دهب كل موجة. استثمار طويل الأجل."
  }
};

export const TOWER_KEYS = ["archer", "frost", "cannon", "lightning", "sniper", "mine"];
export const LVL_DMG = [1, 1.8, 3.1, 5.2];
export const LVL_RANGE = [0, 10, 22, 38];
export const LVL_RATE = [1, 1.1, 1.22, 1.4];
export const LVL_INCOME = [18, 34, 58, 95];
export const UPGRADE_MULT = [0, 1.4, 2.6, 5.0];

export const ENEMIES = {
  crawler: {
    name: "زاحف الغبار", hp: 40, speed: 68, reward: 6, lives: 1, color: "#c96249", r: 15, from: 1,
    tag: "أساسي",
    trait: "الوحش الأساسي. لوحده تافه، بس بييجي في قطعان وصحته بتتضاعف مع الموجات."
  },
  runner: {
    name: "عدّاء الظل", hp: 30, speed: 130, reward: 7, lives: 1, color: "#e5b546", r: 13, from: 3,
    tag: "سريع",
    trait: "سريع بشكل مستفز وبيعدّي من مدى أبراجك قبل ما تلحق تضرب مرتين. الصقيع بيوقّفه عند حدّه."
  },
  armored: {
    name: "المدرّع", hp: 98, speed: 47, reward: 13, lives: 2, color: "#8d9bb5", r: 17, from: 5, armor: 0.45,
    tag: "درع 45٪",
    trait: "درعه بيقلل أي ضرر 45٪. قنّاص القمر بس هو اللي بيخترقه، والباقي بيخبط في حديد."
  },
  flyer: {
    name: "خفّاش السحاب", hp: 72, speed: 90, reward: 10, lives: 1, color: "#a86cf0", r: 14, from: 6, flying: true,
    tag: "طيران",
    trait: "بيطير فوق الطريق، فمدفع الرعد أعمى عنه تمامًا. اتأكد إن عندك رماة أو برق قبل الموجة 6."
  },
  splitter: {
    name: "المنقسم", hp: 115, speed: 60, reward: 10, lives: 1, color: "#3ecb6f", r: 17, from: 7, split: true,
    tag: "انقسام",
    trait: "لما بيموت بيفرقع لاتنين صغيرين سريعين. اقتله بدري، مش على باب البلّورة."
  },
  healer: {
    name: "معالج الضباب", hp: 108, speed: 58, reward: 15, lives: 1, color: "#e884b4", r: 15, from: 8, healer: true,
    tag: "علاج",
    trait: "بيصلّح كل اللي حواليه وهو ماشي. لو سبته، الموجة كلها بترجع جديدة. ركّز عليه الأول."
  },
  mini: {
    name: "شظية", hp: 26, speed: 98, reward: 2, lives: 1, color: "#7be29d", r: 10, from: 7,
    tag: "متسلل",
    trait: "اللي بيطلع من المنقسم. ضعيفة بس سريعة وبتتسرّب وانت مش واخد بالك."
  },
  boss: {
    name: "ملك الحصار", hp: 600, speed: 38, reward: 160, lives: 8, color: "#e63950", r: 26, from: 10, armor: 0.25, boss: true,
    tag: "زعيم",
    trait: "زعيم كل 10 موجات: صحة مهولة، درع خفيف، ولو وصل بياكل 8 قلوب مرة واحدة. جهّز قدراتك له."
  }
};

export const ENEMY_KEYS = ["crawler", "runner", "armored", "flyer", "splitter", "healer", "mini", "boss"];

export const ABILITIES = {
  meteor:    { name: "شهب",   fullName: "مطر الشهب",    desc: "ضرر كبير لكل اللي على الخريطة", cd: 45, color: "#ffb86b" },
  freeze:    { name: "تجميد", fullName: "تجميد الزمن",  desc: "كل الأعداء بتقف 4 ثواني",       cd: 60, color: "#7dd3fc" },
  overdrive: { name: "نبض",   fullName: "نبض البلّورة", desc: "أبراجك تضرب بسرعة الضعف 8 ثواني", cd: 50, color: "#a78bfa" }
};

/* ---- هندسة الطريق والخريطة ---- */
export const WAY_CELLS = [[-1, 2], [3, 2], [3, 7], [7, 7], [7, 2], [11, 2], [11, 7], [16, 7]];
export const PATH = WAY_CELLS.map((c) => ({ x: (c[0] + 0.5) * CELL, y: (c[1] + 0.5) * CELL }));

export const SEG = [];
export let PATH_LEN = 0;
for (let i = 0; i < PATH.length - 1; i++) {
  const a = PATH[i];
  const b = PATH[i + 1];
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  SEG.push({ a, b, len, start: PATH_LEN, ang: Math.atan2(b.y - a.y, b.x - a.x) });
  PATH_LEN += len;
}

export const PATH_CELLS = {};
for (let i = 0; i < WAY_CELLS.length - 1; i++) {
  const a = WAY_CELLS[i];
  const b = WAY_CELLS[i + 1];
  const dx = Math.sign(b[0] - a[0]);
  const dy = Math.sign(b[1] - a[1]);
  let x = a[0];
  let y = a[1];
  while (x !== b[0] || y !== b[1]) {
    if (x >= 0 && x < COLS) PATH_CELLS[`${x},${y}`] = 1;
    x += dx;
    y += dy;
  }
  if (b[0] >= 0 && b[0] < COLS) PATH_CELLS[`${b[0]},${b[1]}`] = 1;
}

export const DECOR = [
  { c: 5,  r: 4, t: "crystal" },
  { c: 9,  r: 5, t: "rock" },
  { c: 13, r: 4, t: "crystal" },
  { c: 1,  r: 8, t: "rock" },
  { c: 14, r: 1, t: "rock" }
];
export const DECOR_SET = {};
DECOR.forEach((d) => { DECOR_SET[`${d.c},${d.r}`] = d; });

export function posAt(dist) {
  const d = Math.max(0, Math.min(PATH_LEN, dist));
  for (let i = 0; i < SEG.length; i++) {
    const s = SEG[i];
    if (d <= s.start + s.len || i === SEG.length - 1) {
      const t = s.len ? (d - s.start) / s.len : 0;
      return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t, ang: s.ang };
    }
  }
  return { x: PATH[0].x, y: PATH[0].y, ang: 0 };
}

export function hpScale(w) {
  const n = w - 1;
  return 1 + n * 0.24 + n * n * 0.028;
}

export function seeded(seed) {
  let s = (seed * 7919 + 13) | 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function waveComp(w) {
  let q = [];
  const add = (t, n) => { for (let j = 0; j < n; j++) q.push(t); };
  if (w === 1) { add("crawler", 8); return q; }
  if (w === 2) { add("crawler", 13); return q; }
  if (w === 3) { add("crawler", 10); add("runner", 5); }
  else if (w === 4) { add("crawler", 14); add("runner", 6); }
  else if (w === 5) { add("crawler", 12); add("runner", 5); add("armored", 3); }
  else if (w === 6) { add("crawler", 12); add("runner", 6); add("flyer", 6); add("armored", 2); }
  else {
    add("crawler", 10 + Math.floor(w * 0.7));
    add("runner", 4 + Math.floor(w * 0.55));
    add("armored", 2 + Math.floor((w - 5) * 0.4));
    add("flyer", 3 + Math.floor((w - 6) * 0.5));
    if (w >= 7) add("splitter", 2 + Math.floor((w - 7) * 0.4));
    if (w >= 8) add("healer", 1 + Math.floor((w - 8) * 0.28));
    if (w % 10 === 0) q = q.slice(0, Math.floor(q.length * 0.62));
  }
  const rnd = seeded(w);
  for (let i = q.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [q[i], q[j]] = [q[j], q[i]];
  }
  if (w % 10 === 0) {
    q.push("boss");
    if (w >= 30) q.push("runner", "runner", "runner", "boss");
  }
  return q;
}
