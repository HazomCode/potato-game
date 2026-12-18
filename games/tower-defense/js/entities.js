import { TOWERS, W } from "./config.js";

function rr(ctx, x, y, w, h, rad) {
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function poly(ctx, x, y, r, n, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/* ================= بوابة الدخول والبلّورة ================= */
export function drawPortal(ctx, now) {
  const px = 20;
  const py = 150;
  const pulse = 1 + Math.sin(now / 360) * 0.06;

  /* إضاءة سحرية تتسرب على الطريق */
  const spill = ctx.createRadialGradient(px + 8, py, 4, px + 8, py, 74 * pulse);
  spill.addColorStop(0, "rgba(255,95,140,0.45)");
  spill.addColorStop(0.5, "rgba(145,45,175,0.22)");
  spill.addColorStop(1, "rgba(60,20,100,0)");
  ctx.fillStyle = spill;
  ctx.beginPath(); ctx.ellipse(px + 8, py, 54 * pulse, 64 * pulse, 0, 0, Math.PI * 2); ctx.fill();

  /* قوس حجري أسود محفور */
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath(); ctx.ellipse(px + 5, py + 38, 22, 10, 0, 0, Math.PI * 2); ctx.fill();

  /* بوابة الدوامة */
  const vg = ctx.createRadialGradient(px - 2, py, 2, px - 2, py, 34 * pulse);
  vg.addColorStop(0, "#fff2f8");
  vg.addColorStop(0.28, "#ff68a8");
  vg.addColorStop(0.65, "#7e22ce");
  vg.addColorStop(1, "rgba(38,10,66,0)");
  ctx.fillStyle = vg;
  ctx.beginPath(); ctx.ellipse(px, py, 19 * pulse, 38 * pulse, 0, 0, Math.PI * 2); ctx.fill();

  /* حلقات الطاقة الدوارة */
  ctx.save();
  ctx.translate(px, py);
  ctx.strokeStyle = "rgba(255,210,235,0.6)";
  ctx.lineWidth = 1.6;
  ctx.rotate(now / 650);
  ctx.beginPath(); ctx.ellipse(0, 0, 12, 26, 0.3, 0, Math.PI * 1.4); ctx.stroke();
  ctx.rotate(-now / 320);
  ctx.strokeStyle = "rgba(216,180,254,0.5)";
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 32, -0.5, 0, Math.PI * 1.2); ctx.stroke();
  ctx.restore();

  /* أعمدة الحجر المنحوت */
  const pillar = (pyOff) => {
    const g = ctx.createLinearGradient(px - 14, py + pyOff - 12, px + 10, py + pyOff + 12);
    g.addColorStop(0, "#5c6478");
    g.addColorStop(1, "#222636");
    ctx.fillStyle = g;
    rr(ctx, px - 12, py + pyOff - 10, 22, 18, 4);
    ctx.fill();
    ctx.fillStyle = "#f472b6";
    ctx.fillRect(px - 2, py + pyOff - 3, 6, 4);
  };
  pillar(-36);
  pillar(34);
}

export function drawCitadel(ctx, now) {
  const bx = W - 28;
  const by = 450;
  const bob = Math.sin(now / 620) * 3.8;

  /* إضاءة البلّورة على الأرض */
  const glow = ctx.createRadialGradient(bx, by + 6, 4, bx, by + 6, 82);
  glow.addColorStop(0, "rgba(45,212,191,0.45)");
  glow.addColorStop(0.55, "rgba(56,189,248,0.16)");
  glow.addColorStop(1, "rgba(15,40,60,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(bx, by + 6, 82, 0, Math.PI * 2); ctx.fill();

  /* منصة حجرية مدرجة + دعامات برونزية */
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath(); ctx.ellipse(bx + 4, by + 32, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
  poly(ctx, bx, by + 25, 27, 8, Math.PI / 8);
  ctx.fillStyle = "#313a52"; ctx.fill();
  poly(ctx, bx, by + 20, 22, 8, Math.PI / 8);
  const dais = ctx.createLinearGradient(bx - 22, by + 10, bx + 22, by + 30);
  dais.addColorStop(0, "#64748b"); dais.addColorStop(1, "#1e293b");
  ctx.fillStyle = dais; ctx.fill();

  /* حلقة رونية دوارة */
  ctx.save();
  ctx.translate(bx, by + 20);
  ctx.scale(1, 0.42);
  ctx.strokeStyle = "rgba(94,234,212,0.55)";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.lineDashOffset = -now / 45;
  ctx.beginPath(); ctx.arc(0, 0, 23, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  /* جسم البلّورة متعددة الأوجه */
  ctx.save();
  ctx.translate(bx, by - 12 + bob);
  /* الوجه الأيسر الفاتح */
  ctx.fillStyle = "#99f6e4";
  ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(-17, 0); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
  /* الوجه الأيمن الأغمق */
  ctx.fillStyle = "#0d9488";
  ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(17, 0); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
  /* انعكاس داخلي لامع */
  ctx.fillStyle = "rgba(255,255,255,0.42)";
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-9, -4); ctx.lineTo(-1, -12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(204,251,241,0.85)";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, 26); ctx.stroke();
  ctx.restore();
}

/* ================= الأبراج 2.5D الواقعية ================= */
export function drawTower(ctx, t, now, ghost = false, overdrive = false) {
  const d = TOWERS[t.type];
  const x = t.x;
  const y = t.y;
  const ang = t.ang ?? -Math.PI / 2;
  const rec = t.recoil || 0;

  ctx.save();
  if (ghost) ctx.globalAlpha = 0.68;

  /* ظل واقعي على العشب (الضوء من أعلى اليسار) */
  ctx.fillStyle = "rgba(4,8,10,0.46)";
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 18, 25, 11, 0.08, 0, Math.PI * 2);
  ctx.fill();

  /* قاعدة حصن حجري مثمن بحواف مشطوفة */
  poly(ctx, x, y + 9, 25, 8, Math.PI / 8);
  ctx.fillStyle = "#20283c"; ctx.fill();
  poly(ctx, x, y + 4, 24, 8, Math.PI / 8);
  const stoneG = ctx.createLinearGradient(x - 24, y - 20, x + 24, y + 26);
  stoneG.addColorStop(0, t.lvl >= 3 ? "#6b7280" : "#556078");
  stoneG.addColorStop(0.55, "#364156");
  stoneG.addColorStop(1, "#1e2534");
  ctx.fillStyle = stoneG; ctx.fill();
  ctx.strokeStyle = t.lvl >= 2 ? "rgba(242,193,78,0.55)" : "rgba(200,215,235,0.16)";
  ctx.lineWidth = t.lvl >= 3 ? 1.8 : 1.1;
  ctx.stroke();

  /* فتحة داخلية داكنة */
  poly(ctx, x, y + 3, 18, 8, Math.PI / 8);
  ctx.fillStyle = "#141a29"; ctx.fill();

  /* هالة نبض البلّورة */
  if (overdrive && t.type !== "mine" && !ghost) {
    ctx.strokeStyle = `rgba(196,181,253,${0.55 + Math.sin(now / 120) * 0.28})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(x, y + 2, 27, 0, Math.PI * 2); ctx.stroke();
  }

  /* هالة ترقية المستوى الرابع */
  if (t.lvl >= 4 && !ghost) {
    ctx.strokeStyle = "rgba(250,204,21,0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y + 3, 28, 0, Math.PI * 2); ctx.stroke();
  }

  if (t.type === "mine") {
    /* مذبح الندى: حوض ذهبي + بلورة زمردية تطفو */
    const bob = Math.sin(now / 480 + x) * 3;
    ctx.fillStyle = "#153324";
    ctx.beginPath(); ctx.ellipse(x, y + 2, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d9a93f"; ctx.lineWidth = 2; ctx.stroke();

    const pool = ctx.createRadialGradient(x, y + 1, 1, x, y + 1, 12);
    pool.addColorStop(0, "rgba(134,239,172,0.85)");
    pool.addColorStop(1, "rgba(16,80,45,0.2)");
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.ellipse(x, y + 1, 12, 6.5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(x, y - 14 + bob);
    ctx.fillStyle = "#86efac";
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(-10, 2); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#16a34a";
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(10, 2); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill();
    ctx.restore();

    for (let i = 0; i < 2 + Math.min(2, t.lvl - 1); i++) {
      const a = now / 700 + i * ((Math.PI * 2) / (2 + Math.min(2, t.lvl - 1))) + x;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 18, y - 7 + Math.sin(a) * 7 + bob * 0.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (t.type === "frost") {
    /* برج الصقيع: مسلّة جليدية بأنابيب نحاسية */
    const bob = Math.sin(now / 420 + x) * 2.5;
    ctx.fillStyle = "#1b2c40";
    rr(ctx, x - 9, y - 10, 18, 17, 4); ctx.fill();
    ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 11, y - 2); ctx.lineTo(x + 11, y - 2); ctx.stroke();

    /* ضباب صقيع خفيف */
    const mg = ctx.createRadialGradient(x, y - 18, 2, x, y - 18, 24);
    mg.addColorStop(0, "rgba(125,211,252,0.34)");
    mg.addColorStop(1, "rgba(125,211,252,0)");
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(x, y - 18, 24, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(x, y - 24 + bob);
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(-10, 2); ctx.lineTo(0, 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#0284c7";
    ctx.beginPath(); ctx.moveTo(0, -19); ctx.lineTo(10, 2); ctx.lineTo(0, 15); ctx.closePath(); ctx.fill();
    ctx.restore();

    /* حلقة تدوير جليدية */
    ctx.save();
    ctx.translate(x, y - 18);
    ctx.scale(1, 0.36);
    ctx.strokeStyle = "rgba(186,230,253,0.75)";
    ctx.lineWidth = 1.8;
    ctx.rotate(now / 550);
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 1.4); ctx.stroke();
    ctx.restore();
  } else if (t.type === "lightning") {
    /* ملف البرق: برج تسلا نحاسي بحلقات خزفية وشرارات */
    const bob = Math.sin(now / 360 + x) * 1.8;
    ctx.fillStyle = "#2b2f45";
    rr(ctx, x - 6, y - 34, 12, 36, 4); ctx.fill();
    for (let j = 0; j < 3; j++) {
      const cy = y - 10 - j * 9;
      const rw = 13 - j * 1.4;
      const cg = ctx.createLinearGradient(x - rw, cy, x + rw, cy);
      cg.addColorStop(0, "#6d4ad6");
      cg.addColorStop(0.4, "#d8b4fe");
      cg.addColorStop(1, "#3b237a");
      ctx.strokeStyle = cg;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.ellipse(x, cy, rw, 4.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    const orbG = ctx.createRadialGradient(x - 1.5, y - 39 + bob, 1, x, y - 38 + bob, 11);
    orbG.addColorStop(0, "#ffffff");
    orbG.addColorStop(0.45, "#c4b5fd");
    orbG.addColorStop(1, "rgba(124,58,237,0)");
    ctx.fillStyle = orbG;
    ctx.beginPath(); ctx.arc(x, y - 38 + bob, 11, 0, Math.PI * 2); ctx.fill();

    /* شرارة خاملة خفيفة */
    if (!ghost && Math.sin(now / 70 + x * 3) > 0.35) {
      ctx.strokeStyle = "rgba(233,213,255,0.85)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - 2, y - 38 + bob);
      ctx.lineTo(x + (Math.sin(now / 19) * 9), y - 30 + bob);
      ctx.lineTo(x + 8, y - 22 + bob);
      ctx.stroke();
    }
  } else {
    /* أبراج دوّارة: رامي (باليستا)، مدفع (هاون)، قنّاص */
    /* خط ليزر خفيف للقنّاص عند التصويب */
    if (t.type === "sniper" && !ghost && t.target && !t.target.dead) {
      ctx.save();
      ctx.strokeStyle = "rgba(250,204,21,0.22)";
      ctx.lineWidth = 1.1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(ang) * 32, y - 7 + Math.sin(ang) * 32);
      ctx.lineTo(t.target.x, t.target.y - (t.target.def.flying ? 16 : 0));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    /* قاعدة البرج الدائرية */
    const turG = ctx.createRadialGradient(x - 4, y - 8, 2, x, y - 2, 16);
    turG.addColorStop(0, "#4c5a75");
    turG.addColorStop(1, "#1e2536");
    ctx.fillStyle = turG;
    ctx.beginPath(); ctx.arc(x, y - 2, 15, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.translate(x, y - 7);
    ctx.rotate(ang);
    ctx.translate(-rec * 5.5, 0);

    if (t.type === "cannon") {
      /* مدفع ثقيل مصبوب بحديد وبرونز */
      ctx.fillStyle = "#2b2016";
      rr(ctx, -6, -9.5, 16, 19, 4); ctx.fill();
      const barG = ctx.createLinearGradient(0, -8, 0, 8);
      barG.addColorStop(0, "#64748b");
      barG.addColorStop(0.35, "#334155");
      barG.addColorStop(1, "#0f172a");
      ctx.fillStyle = barG;
      rr(ctx, 2, -7.5, 27, 15, 5); ctx.fill();
      ctx.fillStyle = "#d98a3b";
      rr(ctx, 22, -8.5, 6.5, 17, 2.5); ctx.fill();
      rr(ctx, 8, -8, 4, 16, 1.5); ctx.fill();
      /* وميض فوهة المدفع لحظة الإطلاق */
      if (rec > 0.65 && !ghost) {
        const fg = ctx.createRadialGradient(32, 0, 2, 34, 0, 15);
        fg.addColorStop(0, "#ffffff");
        fg.addColorStop(0.5, "#fbbf24");
        fg.addColorStop(1, "rgba(234,88,12,0)");
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(34, 0, 15, 0, Math.PI * 2); ctx.fill();
      }
    } else if (t.type === "sniper") {
      /* بندقية قنص ثقيلة بحامل ومنظار */
      ctx.fillStyle = "#272f3d";
      rr(ctx, -8, -4.5, 16, 9, 3); ctx.fill();
      const rifleG = ctx.createLinearGradient(0, -3, 0, 3);
      rifleG.addColorStop(0, "#94a3b8");
      rifleG.addColorStop(0.5, "#334155");
      rifleG.addColorStop(1, "#0f172a");
      ctx.fillStyle = rifleG;
      rr(ctx, 4, -2.7, 36, 5.4, 2); ctx.fill();
      /* كاتم / مكابح فوهة */
      ctx.fillStyle = "#eab308";
      rr(ctx, 35, -3.8, 7, 7.6, 1.8); ctx.fill();
      /* منظار بصري */
      ctx.fillStyle = "#111827";
      rr(ctx, 2, -6.6, 13, 4.2, 1.8); ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(14, -5.8, 2, 2.6);
    } else {
      /* رامي الشهب: باليستا خشبية/فولاذية بقوس مزدوج مشدود */
      ctx.fillStyle = "#4d3422";
      rr(ctx, -7, -3.5, 22, 7, 2.5); ctx.fill();
      ctx.strokeStyle = "#d4a373";
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(3, 0, 14, -1.18, 1.18); ctx.stroke();
      ctx.strokeStyle = d.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(3, 0, 14, -1.1, 1.1); ctx.stroke();
      /* وتر القوس */
      ctx.strokeStyle = "rgba(226,232,240,0.8)";
      ctx.lineWidth = 1.2;
      const pull = rec * 4;
      ctx.beginPath();
      ctx.moveTo(8, -13); ctx.lineTo(-2 - pull, 0); ctx.lineTo(8, 13);
      ctx.stroke();
      /* سهم متوهج على المجرى */
      ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-2 - pull, 0); ctx.lineTo(22 - pull * 0.4, 0); ctx.stroke();
      ctx.fillStyle = d.color;
      ctx.beginPath(); ctx.moveTo(27 - pull * 0.4, 0); ctx.lineTo(19 - pull * 0.4, -3.6); ctx.lineTo(19 - pull * 0.4, 3.6); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    /* قبعة المحور المعدنية */
    const capG = ctx.createRadialGradient(x - 2, y - 9, 1, x, y - 7, 8.5);
    capG.addColorStop(0, d.color);
    capG.addColorStop(1, d.dark);
    ctx.fillStyle = capG;
    ctx.beginPath(); ctx.arc(x, y - 7, 7.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /* شارات المستوى (1 إلى 4) */
  if (!ghost) {
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = k < t.lvl ? "#facc15" : "rgba(255,255,255,0.16)";
      rr(ctx, x - 15 + k * 8.4, y + 22, 6.4, 3.6, 1.8);
      ctx.fill();
    }
  }
  ctx.restore();
}

/* ================= الأعداء الواقعيين متعددي الأجزاء ================= */
export function drawEnemy(ctx, e, now, options = {}) {
  const d = e.def;
  const fly = Boolean(d.flying);
  const preview = Boolean(options.preview);
  const frozen = Boolean(options.frozen);
  const phase = now / 100 + e.wob * 3;
  const lift = fly ? (preview ? 6 : 22) + Math.sin(now / 160 + e.wob) * 3.5 : 0;
  const x = e.x;
  const y = e.y - lift;
  const flash = (e.flash || 0) > 0;
  const ang = e.ang || 0;
  const facing = Math.cos(ang) < -0.15 ? -1 : 1;

  /* ظل أرضي واقعي منفصل تحت الوحوش الطائرة */
  if (!preview) {
    ctx.fillStyle = fly ? "rgba(4,6,12,0.28)" : "rgba(4,6,12,0.46)";
    ctx.beginPath();
    ctx.ellipse(e.x + 2.5, e.y + (fly ? 6 : d.r * 0.55), d.r * (fly ? 0.72 : 0.96), d.r * (fly ? 0.32 : 0.42), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);

  if (e.type === "crawler") {
    /* زاحف الغبار: خنفساء/عنكبوت درعي بـ 6 أرجل مفصلية ودرع ظهر مقسم وفكوك */
    ctx.rotate(ang);
    const legSwing = Math.sin(phase * 1.4);
    ctx.strokeStyle = flash ? "#fff" : "#2f1916";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    for (let side of [-1, 1]) {
      [-7, 0, 7].forEach((lx, i) => {
        const s = ((i % 2 === 0 ? 1 : -1) * side * legSwing) * 4.5;
        ctx.beginPath();
        ctx.moveTo(lx, side * 5);
        ctx.lineTo(lx + 2 + s * 0.4, side * 12);
        ctx.lineTo(lx - 2 + s, side * 17);
        ctx.stroke();
      });
    }
    /* فكوك أمامية */
    ctx.strokeStyle = flash ? "#fff" : "#d9a082";
    ctx.lineWidth = 2.4;
    const snap = Math.abs(Math.sin(phase * 0.6)) * 2.5;
    ctx.beginPath();
    ctx.moveTo(11, -4); ctx.quadraticCurveTo(18, -7 + snap, 19, -2 + snap);
    ctx.moveTo(11, 4);  ctx.quadraticCurveTo(18, 7 - snap, 19, 2 - snap);
    ctx.stroke();

    /* البطن المقسم */
    const bodyG = ctx.createRadialGradient(-4, -3, 1, -4, 0, 14);
    bodyG.addColorStop(0, flash ? "#fff" : "#d97558");
    bodyG.addColorStop(0.55, flash ? "#fff" : "#7c2e26");
    bodyG.addColorStop(1, flash ? "#fff" : "#2e1211");
    ctx.fillStyle = bodyG;
    ctx.beginPath(); ctx.ellipse(-5, 0, 12, 9.5, 0, 0, Math.PI * 2); ctx.fill();
    /* خطوط تقسيم الدرع */
    ctx.strokeStyle = "rgba(25,8,8,0.6)";
    ctx.lineWidth = 1.4;
    [-9, -5, -1].forEach((rx) => {
      ctx.beginPath(); ctx.moveTo(rx, -7.5); ctx.quadraticCurveTo(rx - 2, 0, rx, 7.5); ctx.stroke();
    });
    /* الصدر والرأس */
    ctx.fillStyle = flash ? "#fff" : "#4a1e1a";
    ctx.beginPath(); ctx.ellipse(7, 0, 7.5, 7, 0, 0, Math.PI * 2); ctx.fill();
    /* لمعة كيتينية */
    ctx.fillStyle = "rgba(255,215,190,0.28)";
    ctx.beginPath(); ctx.ellipse(-4, -4, 6, 2.3, -0.2, 0, Math.PI * 2); ctx.fill();
    /* عيون متوهجة */
    ctx.fillStyle = "#fde047";
    ctx.beginPath(); ctx.arc(11, -3, 1.8, 0, Math.PI * 2); ctx.arc(11, 3, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === "runner") {
    /* عدّاء الظل: ذئب/وحش صائد رشيق بأرجل منطلقة وذيل متموج */
    ctx.rotate(ang);
    const stride = Math.sin(phase * 2.2) * 5;
    /* ذيل متموج */
    ctx.strokeStyle = flash ? "#fff" : "#403119";
    ctx.lineWidth = 3.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.quadraticCurveTo(-17, Math.sin(phase * 1.5) * 6, -24, Math.sin(phase * 1.5 + 1) * 5);
    ctx.stroke();

    /* أرجل سريعة */
    ctx.strokeStyle = flash ? "#fff" : "#1c1917";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, -5); ctx.lineTo(10 + stride, -11);
    ctx.moveTo(6, 5);  ctx.lineTo(10 - stride, 11);
    ctx.moveTo(-6, -5); ctx.lineTo(-10 - stride, -10);
    ctx.moveTo(-6, 5);  ctx.lineTo(-10 + stride, 10);
    ctx.stroke();

    /* جذع رشيق بلمعة ذهبية */
    const furG = ctx.createLinearGradient(-12, -8, 12, 8);
    furG.addColorStop(0, flash ? "#fff" : "#f5c542");
    furG.addColorStop(0.45, flash ? "#fff" : "#5e4314");
    furG.addColorStop(1, flash ? "#fff" : "#1e170b");
    ctx.fillStyle = furG;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.quadraticCurveTo(6, -8.5, -11, -5.5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-11, 5.5);
    ctx.quadraticCurveTo(6, 8.5, 16, 0);
    ctx.closePath();
    ctx.fill();

    /* عرف ظهر داكن */
    ctx.strokeStyle = "rgba(255,230,150,0.5)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke();

    /* أذنان مدببتان + عيون مفترسة */
    ctx.fillStyle = flash ? "#fff" : "#271d0e";
    ctx.beginPath();
    ctx.moveTo(5, -5); ctx.lineTo(1, -11); ctx.lineTo(9, -4);
    ctx.moveTo(5, 5);  ctx.lineTo(1, 11);  ctx.lineTo(9, 4);
    ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath(); ctx.arc(10, -2.6, 1.7, 0, Math.PI * 2); ctx.arc(10, 2.6, 1.7, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === "armored") {
    /* المدرّع: محارب فولاذي ضخم بأكتاف مدرعة ودرع برجي ومسامير (يمشي منتصبًا بـ 2.5D) */
    const bob = Math.abs(Math.sin(phase * 0.7)) * 2.5;
    const step = Math.sin(phase * 0.7) * 3;
    ctx.scale(facing, 1);
    ctx.translate(0, -bob);

    /* أرجل معدنية ثقيلة */
    ctx.fillStyle = flash ? "#fff" : "#2d3748";
    rr(ctx, -10, 4 + step, 8, 12, 3); ctx.fill();
    rr(ctx, 2, 4 - step, 8, 12, 3); ctx.fill();

    /* الجذع المدرّع */
    const chest = ctx.createLinearGradient(-14, -14, 14, 10);
    chest.addColorStop(0, flash ? "#fff" : "#cbd5e1");
    chest.addColorStop(0.5, flash ? "#fff" : "#64748b");
    chest.addColorStop(1, flash ? "#fff" : "#1e293b");
    ctx.fillStyle = chest;
    rr(ctx, -13, -12, 26, 22, 6); ctx.fill();
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.4; ctx.stroke();

    /* أكتاف فولاذية مقوّسة */
    [-13, 13].forEach((sx) => {
      const pg = ctx.createRadialGradient(sx - 2, -11, 1, sx, -8, 10);
      pg.addColorStop(0, flash ? "#fff" : "#e2e8f0");
      pg.addColorStop(1, flash ? "#fff" : "#334155");
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.ellipse(sx, -8, 7.5, 9, sx > 0 ? 0.25 : -0.25, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.1; ctx.stroke();
    });

    /* خوذة ثقيلة بقناع حديدي متوهج */
    ctx.fillStyle = flash ? "#fff" : "#475569";
    ctx.beginPath(); ctx.arc(0, -13, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(-3.5, -14, 9, 2.5);

    /* درع برجي أمامي به خدوش ولمعة معدنية */
    const shG = ctx.createLinearGradient(6, -10, 17, 14);
    shG.addColorStop(0, flash ? "#fff" : "#f1f5f9");
    shG.addColorStop(0.5, flash ? "#fff" : "#7c8ea6");
    shG.addColorStop(1, flash ? "#fff" : "#1f2937");
    ctx.fillStyle = shG;
    rr(ctx, 5, -9, 12, 23, 3.5); ctx.fill();
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath(); ctx.arc(11, 2, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(7, -6, 2, 2); ctx.fillRect(13, -6, 2, 2);
    ctx.fillRect(7, 9, 2, 2); ctx.fillRect(13, 9, 2, 2);
  } else if (e.type === "flyer") {
    /* خفّاش السحاب: غارغويل/تنين بأجنحة جلدية معرقة وعظام بارزة */
    ctx.rotate(ang);
    const flap = Math.sin(now / 65 + e.wob);
    const span = 27 + flap * 5;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(1, s);
      const wingG = ctx.createLinearGradient(2, 2, -12, span);
      wingG.addColorStop(0, flash ? "#fff" : "#9333ea");
      wingG.addColorStop(0.55, flash ? "#fff" : "#4c1d95");
      wingG.addColorStop(1, flash ? "#fff" : "#1e1b4b");
      ctx.fillStyle = wingG;
      ctx.beginPath();
      ctx.moveTo(4, 3);
      ctx.quadraticCurveTo(10, span * 0.65, -4, span);
      ctx.quadraticCurveTo(-5, span * 0.65, -9, span * 0.78);
      ctx.quadraticCurveTo(-10, span * 0.45, -14, span * 0.55);
      ctx.lineTo(-9, 3);
      ctx.closePath();
      ctx.fill();
      /* عظام الجناح */
      ctx.strokeStyle = flash ? "#fff" : "#d8b4fe";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4, 3); ctx.lineTo(-4, span);
      ctx.moveTo(2, 5); ctx.lineTo(-9, span * 0.75);
      ctx.moveTo(0, 5); ctx.lineTo(-13, span * 0.52);
      ctx.stroke();
      ctx.restore();
    }
    /* ذيل مدبب */
    ctx.strokeStyle = flash ? "#fff" : "#581c87";
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-20, Math.sin(phase) * 3); ctx.stroke();
    /* جسم ورأس ذو قرون */
    ctx.fillStyle = flash ? "#fff" : "#3b0764";
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = flash ? "#fff" : "#c084fc";
    ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(15, -9); ctx.lineTo(13, -1); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, 4); ctx.lineTo(15, 9); ctx.lineTo(13, 1); ctx.fill();
    ctx.fillStyle = "#f472b6";
    ctx.beginPath(); ctx.arc(8, -2.5, 1.8, 0, Math.PI * 2); ctx.arc(8, 2.5, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === "splitter") {
    /* المنقسم: كائن هلامي حيوي شبه شفاف بداخله نواتان تدوران */
    ctx.beginPath();
    const pts = 18;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rad = 16.5 + Math.sin(a * 3 + phase * 1.1) * 2.2 + Math.cos(a * 2 - phase * 0.9) * 1.4;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const slG = ctx.createRadialGradient(-4, -5, 2, 0, 0, 19);
    slG.addColorStop(0, flash ? "#fff" : "rgba(187,247,208,0.88)");
    slG.addColorStop(0.55, flash ? "#fff" : "rgba(22,163,74,0.78)");
    slG.addColorStop(1, flash ? "#fff" : "rgba(5,46,22,0.92)");
    ctx.fillStyle = slG;
    ctx.fill();
    ctx.strokeStyle = "rgba(134,239,172,0.75)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    /* النواتان الصغيرتان بالداخل */
    const oa = now / 380 + e.wob;
    [-1, 1].forEach((s) => {
      const nx = Math.cos(oa + (s > 0 ? Math.PI : 0)) * 5.8;
      const ny = Math.sin(oa + (s > 0 ? Math.PI : 0)) * 4.2;
      ctx.fillStyle = "#dcfce7";
      ctx.beginPath(); ctx.arc(nx, ny, 4.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#15803d";
      ctx.beginPath(); ctx.arc(nx + 1, ny + 0.5, 2, 0, Math.PI * 2); ctx.fill();
    });
    /* لمعة رطبة */
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath(); ctx.ellipse(-5, -8, 6, 2.5, -0.45, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === "healer") {
    /* معالج الضباب: كاهن/شبح ملفوف برداء ممزق وهالة شفاء وعصا متوهجة */
    const hover = Math.sin(now / 260 + e.wob) * 2.5;
    if (!preview) {
      const aura = 30 + Math.sin(now / 200) * 6;
      const ag = ctx.createRadialGradient(0, 0, 8, 0, 0, aura);
      ag.addColorStop(0, "rgba(244,114,182,0.02)");
      ag.addColorStop(0.7, "rgba(244,114,182,0.2)");
      ag.addColorStop(1, "rgba(244,114,182,0)");
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(0, 0, aura, 0, Math.PI * 2); ctx.fill();
    }
    ctx.scale(facing, 1);
    ctx.translate(0, -hover);

    /* رداء متدلي ممزق */
    const robeG = ctx.createLinearGradient(0, -18, 0, 16);
    robeG.addColorStop(0, flash ? "#fff" : "#be185d");
    robeG.addColorStop(0.55, flash ? "#fff" : "#4a0e2f");
    robeG.addColorStop(1, flash ? "#fff" : "#1a0714");
    ctx.fillStyle = robeG;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(13, 12);
    ctx.lineTo(6, 9);
    ctx.lineTo(0, 14);
    ctx.lineTo(-6, 9);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(251,207,232,0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    /* قلنسوة مظلمة وعيون وردية */
    ctx.fillStyle = "#190713";
    ctx.beginPath(); ctx.ellipse(0, -9, 6.2, 7.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fbcfe8";
    ctx.beginPath(); ctx.arc(-1.8, -9.5, 1.5, 0, Math.PI * 2); ctx.arc(3.2, -9.5, 1.5, 0, Math.PI * 2); ctx.fill();

    /* عصا الشفاء المذهبة */
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(11, 12); ctx.lineTo(13, -15); ctx.stroke();
    ctx.fillStyle = "#f9a8d4";
    ctx.beginPath(); ctx.arc(13, -16, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(12.2, -18.5, 1.6, 5);
    ctx.fillRect(10.5, -16.8, 5, 1.6);
  } else if (e.type === "mini") {
    /* شظية: يرقة سامة سريعة */
    ctx.rotate(ang);
    ctx.strokeStyle = flash ? "#fff" : "#14532d";
    ctx.lineWidth = 1.8;
    const s = Math.sin(phase * 2.5) * 3;
    [-3, 3].forEach((lx) => {
      ctx.beginPath();
      ctx.moveTo(lx, -5); ctx.lineTo(lx + s, -10);
      ctx.moveTo(lx, 5);  ctx.lineTo(lx - s, 10);
      ctx.stroke();
    });
    const mg = ctx.createRadialGradient(2, -2, 1, 0, 0, 10);
    mg.addColorStop(0, flash ? "#fff" : "#bbf7d0");
    mg.addColorStop(1, flash ? "#fff" : "#15803d");
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.ellipse(0, 0, 9.5, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fef08a";
    ctx.beginPath(); ctx.arc(5.5, -2.2, 1.4, 0, Math.PI * 2); ctx.arc(5.5, 2.2, 1.4, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === "boss") {
    /* ملك الحصار: عملاق الأوبسيديان والنار بدروع مسننة وتاج مصهور */
    const stomp = Math.abs(Math.sin(phase * 0.55)) * 3;
    const stride = Math.sin(phase * 0.55) * 3.5;

    if (!preview) {
      const heat = ctx.createRadialGradient(0, 0, 10, 0, 0, 44);
      heat.addColorStop(0, "rgba(255,60,70,0.34)");
      heat.addColorStop(1, "rgba(255,20,40,0)");
      ctx.fillStyle = heat;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
    }

    ctx.scale(facing, 1);
    ctx.translate(0, -stomp);

    /* عباءة حديد/لهب خلفية */
    ctx.fillStyle = "#4c0519";
    ctx.beginPath();
    ctx.moveTo(-14, -14); ctx.lineTo(-28, 12); ctx.lineTo(-10, 16); ctx.closePath();
    ctx.fill();

    /* أرجل ثقيلة */
    ctx.fillStyle = flash ? "#fff" : "#1c1917";
    rr(ctx, -16, 10 + stride, 13, 15, 4); ctx.fill();
    rr(ctx, 3, 10 - stride, 13, 15, 4); ctx.fill();

    /* جذع أوبسيديان تتخلله شقوق حمم */
    const bg = ctx.createLinearGradient(-22, -22, 22, 18);
    bg.addColorStop(0, flash ? "#fff" : "#44403c");
    bg.addColorStop(0.55, flash ? "#fff" : "#1c1917");
    bg.addColorStop(1, flash ? "#fff" : "#0c0a09");
    ctx.fillStyle = bg;
    poly(ctx, 0, -2, 23, 8, Math.PI / 8);
    ctx.fill();
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, -8); ctx.lineTo(0, -2); ctx.lineTo(10, -9);
    ctx.moveTo(0, -2); ctx.lineTo(-2, 12);
    ctx.stroke();

    /* قلب فرن منصهر بالصدر */
    const core = ctx.createRadialGradient(0, -1, 1, 0, -1, 8);
    core.addColorStop(0, "#fef08a");
    core.addColorStop(0.55, "#f97316");
    core.addColorStop(1, "rgba(220,38,38,0)");
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(0, -1, 8, 0, Math.PI * 2); ctx.fill();

    /* أكتاف ضخمة مسننة */
    [-20, 20].forEach((sx) => {
      const side = Math.sign(sx);
      ctx.fillStyle = flash ? "#fff" : "#292524";
      ctx.beginPath(); ctx.ellipse(sx, -11, 10, 12, side * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = "#e7e5e4";
      ctx.beginPath();
      ctx.moveTo(sx + side * 4, -20); ctx.lineTo(sx + side * 12, -29); ctx.lineTo(sx + side * 8, -14);
      ctx.closePath(); ctx.fill();
    });

    /* الرأس والتاج والقرون المشتعلة */
    ctx.fillStyle = flash ? "#fff" : "#1c1917";
    ctx.beginPath(); ctx.arc(0, -20, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(-11, -24); ctx.lineTo(-10, -35); ctx.lineTo(-4, -29);
    ctx.lineTo(0, -38); ctx.lineTo(4, -29); ctx.lineTo(10, -35); ctx.lineTo(11, -24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff2038";
    ctx.beginPath(); ctx.arc(-2, -20, 2.2, 0, Math.PI * 2); ctx.arc(5, -20, 2.2, 0, Math.PI * 2); ctx.fill();

    /* سلاح رمح حصار عملاق */
    ctx.strokeStyle = "#57534e"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(16, 16); ctx.lineTo(29, -24); ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.moveTo(29, -24); ctx.lineTo(36, -15); ctx.lineTo(25, -10); ctx.closePath(); ctx.fill();
  }

  ctx.restore();

  /* حلقة صقيع / تجميد واضحة */
  if (!preview && ((e.slowT || 0) > 0 || frozen)) {
    ctx.strokeStyle = frozen ? "rgba(186,230,253,0.95)" : "rgba(125,211,252,0.75)";
    ctx.lineWidth = frozen ? 2.4 : 1.7;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.arc(x, y, d.r + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  /* شريط صحة أنيق */
  if (!preview && e.hp < e.maxHp) {
    const bw = d.boss ? 62 : 34;
    const bh = d.boss ? 7 : 4.8;
    const bx = x - bw / 2;
    const by = y - d.r - (d.boss ? 27 : 15);
    ctx.fillStyle = "rgba(5,7,14,0.88)";
    rr(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, 4);
    ctx.fill();
    const f = Math.max(0, Math.min(1, e.hp / e.maxHp));
    ctx.fillStyle = f > 0.55 ? "#4ade80" : f > 0.25 ? "#facc15" : "#fb7185";
    if (f > 0) {
      rr(ctx, bx, by, bw * f, bh, 3);
      ctx.fill();
    }
    if (d.boss) {
      ctx.strokeStyle = "rgba(250,204,21,0.55)";
      ctx.lineWidth = 1;
      rr(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, 4);
      ctx.stroke();
    }
  }
}

/* ================= المقذوفات ================= */
export function drawProjectile(ctx, p) {
  const ang = Math.atan2(p.ty - p.y, p.tx - p.x);
  ctx.save();
  if (p.type === "cannon") {
    /* ظل القذيفة على الأرض */
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 5.5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    /* قذيفة ملتهبة */
    const cg = ctx.createRadialGradient(p.x - 1.5, p.y - 1.5, 1, p.x, p.y, 7);
    cg.addColorStop(0, "#fff7ed");
    cg.addColorStop(0.5, "#f97316");
    cg.addColorStop(1, "#1e293b");
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(p.x, p.y, 6.2, 0, Math.PI * 2); ctx.fill();
  } else if (p.type === "archer") {
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    ctx.strokeStyle = "rgba(226,232,240,0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(6, 0); ctx.stroke();
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(3, -3); ctx.lineTo(3, 3); ctx.closePath(); ctx.fill();
  } else if (p.type === "frost") {
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(0, -3.5); ctx.lineTo(-6, 0); ctx.lineTo(0, 3.5); ctx.closePath(); ctx.fill();
  } else if (p.type === "sniper") {
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(8, 0); ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(8, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
