export const DPR = Math.min(2, Math.max(1, Math.ceil(globalThis.devicePixelRatio || 1)));
export const DIFFS = {
  easy:      { name: "سهل",   gold: 330, lives: 25, hp: 0.75, reward: 1.15, interest: 0.12 },
  normal:    { name: "متوسط", gold: 270, lives: 20, hp: 1.00, reward: 1.00, interest: 0.10 },
  hard:      { name: "صعب",   gold: 230, lives: 15, hp: 1.35, reward: 0.92, interest: 0.08 },
  nightmare: { name: "كابوس", gold: 215, lives: 10, hp: 1.60, reward: 0.86, interest: 0.06 }
};


export const TOWERS = {
  archer: {
    name: "رشاش مزدوج", short: "رشاش", sprite: 0, cost: 50, dmg: 11, range: 152, rate: 2.2,
    color: "#b7e47d", air: true, special: "سريع ورخيص ضد العربات الخفيفة والطيران."
  },
  frost: {
    name: "مدفع التبريد", short: "تجميد", sprite: 1, cost: 70, dmg: 5, range: 132, rate: 1.6,
    color: "#77deff", air: true, special: "يبطّئ الهدف بنسبة ٤٥٪. حطّه جنب الأسلحة الثقيلة."
  },
  cannon: {
    name: "مدفع ميدان", short: "مدفع", sprite: 2, cost: 100, dmg: 42, range: 144, rate: 0.55,
    color: "#ffae58", air: false, splash: 72, special: "قذائف متفجّرة ضد تجمعات القوات البرية."
  },
  lightning: {
    name: "ملف تسلا", short: "تسلا", sprite: 3, cost: 130, dmg: 20, range: 156, rate: 0.95,
    color: "#cd94ff", air: true, chain: 3, special: "الصاعقة بتتنقل بين ٣ أهداف. كل ترقية تزود هدف."
  },
  sniper: {
    name: "قنّاص خارق", short: "قنّاص", sprite: 4, cost: 150, dmg: 112, range: 292, rate: 0.4,
    color: "#ffce5a", air: true, pierce: true, special: "طلقات بعيدة المدى تخترق الدروع بالكامل."
  },
  mine: {
    name: "مخزن إمداد", short: "إمداد", sprite: 5, cost: 90, dmg: 0, range: 0, rate: 0,
    color: "#ffce5a", air: false, income: 18, special: "يكسبك ١٨ ذهب آخر كل موجة. مفيهوش سلاح."
  },
  rockets: {
    name: "راجمة صواريخ", short: "صواريخ", sprite: 6, cost: 185, dmg: 68, range: 216, rate: 0.53,
    color: "#ff7158", air: true, splash: 65, special: "صواريخ موجّهة بتضرب القوات البرية والجوية في نفس الانفجار."
  },
  flame: {
    name: "قاذف لهب", short: "لهب", sprite: 7, cost: 115, dmg: 11, range: 115, rate: 3.2,
    color: "#ff8938", air: false, special: "يحرق كل العربات في مخروط قصير. الحريق مستمر لثانيتين."
  },
  flak: {
    name: "مضاد طيران", short: "مضاد جوي", sprite: 8, cost: 105, dmg: 35, range: 232, rate: 2.3,
    color: "#80baff", air: true, airOnly: true, special: "يتعقّب الطائرات فقط. مدى واسع ونيران سريعة."
  }
};
export const TOWER_KEYS = Object.keys(TOWERS);
export const LVL_DMG = [1, 1.8, 3.1, 5.2];
export const LVL_RANGE = [0, 10, 22, 38];
export const LVL_RATE = [1, 1.1, 1.22, 1.4];
export const LVL_INCOME = [18, 34, 58, 95];
export const UPGRADE_MULT = [0, 1.4, 2.6, 5.0];


export const ENEMIES = {
  crawler: { name: "جيب استطلاع", sprite: 12, hp: 40, speed: 68, reward: 6, lives: 1, r: 19, from: 1,
    tag: "دورية", trait: "بتهاجم في أرتال كبيرة. الرشاشات كفاية في البداية." },
  runner: { name: "عربة سباق", sprite: 13, hp: 30, speed: 130, reward: 7, lives: 1, r: 17, from: 3,
    tag: "سريعة", trait: "بتخرج من مدى المدفع بسرعة. استخدم التبريد قبل المنعطفات." },
  armored: { name: "دبابة ثقيلة", sprite: 14, hp: 98, speed: 47, reward: 13, lives: 2, r: 23, from: 5, armor: 0.45,
    tag: "درع ٤٥٪", trait: "الدرع يقلّل الضرر. القنّاص بيخترقه." },
  flyer: { name: "مروحية", sprite: 15, hp: 72, speed: 90, reward: 10, lives: 1, r: 23, from: 6, flying: true,
    tag: "طيران", trait: "المدفع واللّهب ما بيضربوش الطيران. جهّز دفاع جوي." },
  splitter: { name: "ناقلة جنود", sprite: 16, hp: 115, speed: 60, reward: 10, lives: 2, r: 22, from: 7, split: true,
    tag: "ناقلة", trait: "بتنزّل دراجتين سريعتين لما تتدمّر. وقّفها بعيد عن القاعدة." },
  mini: { name: "دراجة هجومية", sprite: 18, hp: 26, speed: 98, reward: 2, lives: 1, r: 12, from: 7,
    tag: "خفيفة", trait: "بتخرج من الناقلة المدمرة. سريعة لكن ضعيفة." },
  healer: { name: "عربة صيانة", sprite: 17, hp: 108, speed: 58, reward: 15, lives: 1, r: 20, from: 8, healer: true,
    tag: "إصلاح", trait: "بتصلّح وحدات العدو القريبة وهي ماشية." },
  boss: { name: "المدرّعة الجبّارة", sprite: 19, hp: 660, speed: 38, reward: 160, lives: 8, r: 35, from: 10, armor: 0.25, boss: true,
    tag: "زعيم", trait: "بتخصم ٨ من سلامة القاعدة لو عدّت. استخدم القنّاص والتعزيز." },
  jammer: { name: "عربة تشويش", sprite: 20, hp: 115, speed: 59, reward: 17, lives: 2, r: 21, from: 11, jam: 132,
    tag: "تشويش", trait: "بتنصّف سرعة إطلاق الأبراج القريبة. استهدفها من بعيد." },
  dozer: { name: "جرّافة مصفّحة", sprite: 21, hp: 185, speed: 46, reward: 20, lives: 3, r: 25, from: 14, armor: 0.31, resist: true,
    tag: "مقاومة", trait: "بتقاوم إبطاء مدفع التبريد. النبضة الكهرومغناطيسية بتوقّفها." },
  jet: { name: "مقاتلة نفّاثة", sprite: 22, hp: 88, speed: 157, reward: 18, lives: 2, r: 21, from: 16, flying: true,
    tag: "طيران سريع", trait: "سريعة جداً. وزّع مضادات الطيران على الطريق." },
  siege: { name: "حاملة الصواريخ", sprite: 23, hp: 910, speed: 43, reward: 240, lives: 10, r: 37, from: 20, armor: 0.3, boss: true, resist: true,
    tag: "زعيم", trait: "بتقاوم التبريد وبتخصم ١٠ من سلامة القاعدة. ركّز النيران عليها." }
};
export const ENEMY_KEYS = Object.keys(ENEMIES);

export const ABILITIES = {
  meteor: { name: "غارة", desc: "قصف جوي يصيب كل الأعداء ويتخطّى الدروع", cd: 45, color: "#ff9756" },
  freeze: { name: "نبضة", desc: "تعطيل كل العربات والطائرات ٤ ثواني", cd: 60, color: "#7ee7ff" },
  overdrive: { name: "تعزيز", desc: "مضاعفة سرعة إطلاق النار ٨ ثواني", cd: 50, color: "#d6a1ff" }
};

export function hpScale(w) {
  const n = Math.min(w, 30) - 1;
  const base = 1 + n * 0.24 + n * n * 0.028 + Math.max(0, n - 9) ** 2 * 0.016;
  // The seventh sector (waves 31-35) grows gently so a full arsenal can hold it.
  return w > 30 ? base * (0.94 + (w - 30) * 0.02) : base;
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
    if (w >= 11) add("jammer", 1 + Math.floor((w - 11) / 6));
    if (w >= 14) add("dozer", 1 + Math.floor((w - 14) / 4));
    if (w >= 16) add("jet", 2 + Math.floor((w - 16) / 3));
  }
  const rnd = seeded(w);
  for (let i = q.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [q[i], q[j]] = [q[j], q[i]];
  }
  if (w % 10 === 0) {
    q.length = Math.floor(q.length * 0.7);
    if (w >= 30) q.push("boss", "runner", "jammer", "runner");
    q.push(w >= 20 ? "siege" : "boss");
  }
  return q;
}
