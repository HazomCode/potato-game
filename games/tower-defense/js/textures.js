import { W, H, CELL, COLS, ROWS, DPR, PATH, PATH_CELLS, DECOR, seeded, posAt, PATH_LEN } from "./config.js";

function roundRectPath(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function polyPath(c, x, y, r, n, rot = 0) {
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
}

function drawGroundBase(c, rnd) {
  /* خلفية الوادي الليلي المحيط بالقلعة */
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0b1120");
  bg.addColorStop(0.5, "#0d1626");
  bg.addColorStop(1, "#080d18");
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  /* قاعدة جرف صخري مرتفع يعطي إحساس بالارتفاع 2.5D */
  c.fillStyle = "#12131c";
  roundRectPath(c, 4, 15, W - 8, H - 15, 22);
  c.fill();
  c.fillStyle = "#272b3b";
  roundRectPath(c, 4, 9, W - 8, H - 15, 22);
  c.fill();

  /* أرضية عشبية طبيعية بدرجات واقعية (زيتوني/زمردي غامق دافئ مع ضوء قمر من أعلى اليسار) */
  c.save();
  roundRectPath(c, 4, 4, W - 8, H - 14, 20);
  c.clip();

  const meadow = c.createRadialGradient(W * 0.18, H * 0.14, 40, W * 0.52, H * 0.55, W * 0.85);
  meadow.addColorStop(0, "#2f4b3c");
  meadow.addColorStop(0.45, "#233a30");
  meadow.addColorStop(0.85, "#192a27");
  meadow.addColorStop(1, "#121f20");
  c.fillStyle = meadow;
  c.fillRect(0, 0, W, H);

  /* بقع تربة وطحلب طبيعية (Organic noise patches) */
  for (let i = 0; i < 95; i++) {
    const px = rnd() * W;
    const py = rnd() * H;
    const rx = 28 + rnd() * 78;
    const ry = rx * (0.45 + rnd() * 0.45);
    const rot = rnd() * Math.PI;
    const tone = rnd();
    c.save();
    c.translate(px, py);
    c.rotate(rot);
    const g = c.createRadialGradient(0, 0, 2, 0, 0, rx);
    if (tone < 0.35) {
      g.addColorStop(0, "rgba(74,104,64,0.16)");
      g.addColorStop(1, "rgba(74,104,64,0)");
    } else if (tone < 0.68) {
      g.addColorStop(0, "rgba(18,32,26,0.22)");
      g.addColorStop(1, "rgba(18,32,26,0)");
    } else {
      g.addColorStop(0, "rgba(92,82,56,0.12)");
      g.addColorStop(1, "rgba(92,82,56,0)");
    }
    c.scale(1, ry / rx);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, rx, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  /* تقطيع خفيف جدًا للخانات يساعد البناء دون كسر الواقعية */
  for (let col = 0; col < COLS; col++) {
    for (let row = 0; row < ROWS; row++) {
      if ((col + row) % 2 === 0) {
        c.fillStyle = "rgba(255,255,255,0.016)";
        c.fillRect(col * CELL, row * CELL, CELL, CELL);
      }
    }
  }
  c.strokeStyle = "rgba(8,18,16,0.22)";
  c.lineWidth = 0.85;
  for (let col = 1; col < COLS; col++) {
    c.beginPath(); c.moveTo(col * CELL, 0); c.lineTo(col * CELL, H); c.stroke();
  }
  for (let row = 1; row < ROWS; row++) {
    c.beginPath(); c.moveTo(0, row * CELL); c.lineTo(W, row * CELL); c.stroke();
  }

  /* حبيبات تربة دقيقة + خصلات عشب بظلها */
  for (let i = 0; i < 620; i++) {
    const x = 10 + rnd() * (W - 20);
    const y = 10 + rnd() * (H - 22);
    if (PATH_CELLS[`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`]) continue;
    const isBlades = rnd() < 0.6;
    if (isBlades) {
      const h = 3.5 + rnd() * 5;
      const lean = (rnd() - 0.5) * 4;
      c.strokeStyle = "rgba(10,18,14,0.34)";
      c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x + 1, y + 1); c.lineTo(x + lean + 1.5, y - h * 0.7 + 1); c.stroke();
      const shade = Math.floor(110 + rnd() * 65);
      c.strokeStyle = `rgba(${Math.floor(shade * 0.55)},${shade},${Math.floor(shade * 0.5)},0.34)`;
      c.lineWidth = 1.1;
      c.beginPath();
      c.moveTo(x, y); c.lineTo(x + lean, y - h);
      if (rnd() > 0.5) {
        c.moveTo(x + 1.8, y); c.lineTo(x + 1.8 - lean * 0.5, y - h * 0.8);
      }
      c.stroke();
    } else {
      c.fillStyle = rnd() > 0.45 ? "rgba(125,135,120,0.13)" : "rgba(15,24,18,0.22)";
      c.beginPath();
      c.ellipse(x, y, 1.1 + rnd() * 2, 0.9 + rnd() * 1.3, rnd() * 3, 0, Math.PI * 2);
      c.fill();
    }
  }

  /* الطريق الترابي/الحجري المحفور مع حواف صخرية وأثر عربات */
  const strokePath = (w, col, dx = 0, dy = 0) => {
    c.save();
    c.translate(dx, dy);
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineJoin = "round";
    c.lineCap = "round";
    c.beginPath();
    PATH.forEach((p, idx) => (idx ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.stroke();
    c.restore();
  };

  /* ظل الحفرة المحيطة بالطريق */
  strokePath(64, "rgba(8,14,12,0.48)", 0, 2);
  /* حافة الطين والطحلب */
  strokePath(58, "#3e3628");
  strokePath(53, "#5e4e3a");
  /* إضاءة شفة الطريق من فوق شمال */
  strokePath(49, "#7d684c");
  /* قلب الطريق الترابي المضغوط */
  strokePath(44, "#6f5b43");

  /* أخاديد عجلات عربات الحصار */
  strokePath(26, "rgba(42,33,24,0.28)");
  strokePath(17, "rgba(122,102,75,0.34)");

  /* بلاط وحجارة مرصوفة متفرقة على الطريق تعطي ملمس واقعي */
  for (let d = 16; d < PATH_LEN - 16; d += 18 + rnd() * 18) {
    const p = posAt(d);
    const nx = -Math.sin(p.ang);
    const ny = Math.cos(p.ang);
    const off = (rnd() - 0.5) * 28;
    const sx = p.x + nx * off;
    const sy = p.y + ny * off;
    const rw = 5 + rnd() * 8;
    const rh = 3.5 + rnd() * 5;
    c.save();
    c.translate(sx, sy);
    c.rotate(p.ang + (rnd() - 0.5) * 0.6);
    c.fillStyle = "rgba(25,18,12,0.35)";
    roundRectPath(c, -rw / 2 + 1, -rh / 2 + 1.4, rw, rh, 2);
    c.fill();
    const stoneLum = 108 + Math.floor(rnd() * 38);
    c.fillStyle = `rgba(${stoneLum},${stoneLum - 12},${stoneLum - 26},0.48)`;
    roundRectPath(c, -rw / 2, -rh / 2, rw, rh, 2);
    c.fill();
    c.strokeStyle = "rgba(235,220,195,0.2)";
    c.lineWidth = 0.7;
    c.beginPath(); c.moveTo(-rw / 2 + 1, -rh / 2 + 0.8); c.lineTo(rw / 2 - 1, -rh / 2 + 0.8); c.stroke();
    c.restore();
  }

  /* حصى دقيقة وتراب حول حواف المسار */
  Object.keys(PATH_CELLS).forEach((k) => {
    const [col, row] = k.split(",").map(Number);
    for (let j = 0; j < 10; j++) {
      const px = col * CELL + 4 + rnd() * 52;
      const py = row * CELL + 4 + rnd() * 52;
      c.fillStyle = rnd() > 0.5 ? "rgba(42,32,22,0.35)" : "rgba(182,160,128,0.22)";
      c.beginPath();
      c.ellipse(px, py, 1.2 + rnd() * 2.8, 0.9 + rnd() * 1.9, rnd() * 3, 0, Math.PI * 2);
      c.fill();
    }
  });

  /* أسهم حجرية محفورة باهتة لتوضيح اتجاه الزحف بدون كسر الجو */
  for (let dd = 120; dd < PATH_LEN - 70; dd += 215) {
    const p = posAt(dd);
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.ang);
    c.strokeStyle = "rgba(240,218,175,0.22)";
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(-6, -8); c.lineTo(5, 0); c.lineTo(-6, 8);
    c.stroke();
    c.restore();
  }

  /* شجيرات وأطراف صنوبر داكنة حول حدود الخريطة (بعيدة عن خانات البناء) */
  const drawEdgePine = (x, y, rad) => {
    c.fillStyle = "rgba(4,9,7,0.45)";
    c.beginPath(); c.ellipse(x + 4, y + 6, rad * 1.05, rad * 0.72, 0, 0, Math.PI * 2); c.fill();
    for (let layer = 0; layer < 3; layer++) {
      const lr = rad * (1 - layer * 0.24);
      const lx = x - layer * 1.8;
      const ly = y - layer * 2.2;
      c.fillStyle = layer === 0 ? "#12241c" : layer === 1 ? "#1b3629" : "#274c39";
      polyPath(c, lx, ly, lr, 9, rnd() * 1.2);
      c.fill();
    }
  };
  for (let x = 22; x < W - 20; x += 52) {
    if (rnd() > 0.35) drawEdgePine(x + (rnd() - 0.5) * 16, -4 + rnd() * 8, 13 + rnd() * 6);
    if (rnd() > 0.35) drawEdgePine(x + (rnd() - 0.5) * 16, H - 12 + rnd() * 8, 13 + rnd() * 6);
  }
  for (let y = 26; y < H - 24; y += 54) {
    if (Math.abs(y - 150) > 65 && rnd() > 0.4) drawEdgePine(-4 + rnd() * 8, y, 13 + rnd() * 6);
    if (Math.abs(y - 450) > 72 && rnd() > 0.4) drawEdgePine(W - 6 + rnd() * 8, y, 13 + rnd() * 6);
  }

  /* تظليل ناعم جدًا لحواف الساحة (Edge ambient occlusion) */
  const innerShade = c.createRadialGradient(W * 0.5, H * 0.5, W * 0.34, W * 0.5, H * 0.5, W * 0.68);
  innerShade.addColorStop(0, "rgba(0,0,0,0)");
  innerShade.addColorStop(1, "rgba(4,7,14,0.42)");
  c.fillStyle = innerShade;
  c.fillRect(0, 0, W, H);

  c.restore();

  /* حافة علوية معدنية/حجرية خفيفة للساحة */
  c.strokeStyle = "rgba(180,210,200,0.12)";
  c.lineWidth = 1.4;
  roundRectPath(c, 5, 5, W - 10, H - 16, 20);
  c.stroke();
}

function drawRockFormation(c, x, y, rnd) {
  /* ظل اتجاهي ناحية اليمين والأسفل */
  c.fillStyle = "rgba(5,9,8,0.48)";
  c.beginPath();
  c.ellipse(x + 7, y + 12, 26, 12, 0.12, 0, Math.PI * 2);
  c.fill();

  /* صخور متدرجة بأوجه مضاءة ومظللة (Faceted Granite) */
  const drawStone = (ox, oy, rad, rot) => {
    c.save();
    c.translate(x + ox, y + oy);
    c.rotate(rot);
    polyPath(c, 0, 0, rad, 7, 0.25);
    const g = c.createLinearGradient(-rad, -rad, rad, rad);
    g.addColorStop(0, "#7c8591");
    g.addColorStop(0.45, "#515a66");
    g.addColorStop(1, "#2a303a");
    c.fillStyle = g;
    c.fill();

    /* وجه علوي مضيء */
    c.beginPath();
    c.moveTo(-rad * 0.85, -rad * 0.2);
    c.lineTo(-rad * 0.2, -rad * 0.85);
    c.lineTo(rad * 0.55, -rad * 0.35);
    c.lineTo(0, rad * 0.1);
    c.closePath();
    c.fillStyle = "rgba(210,224,235,0.2)";
    c.fill();

    /* شرخ صخري */
    c.strokeStyle = "rgba(18,22,28,0.6)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-rad * 0.15, -rad * 0.25);
    c.lineTo(rad * 0.22, rad * 0.2);
    c.lineTo(rad * 0.05, rad * 0.65);
    c.stroke();

    c.strokeStyle = "rgba(15,20,26,0.55)";
    c.lineWidth = 1.1;
    polyPath(c, 0, 0, rad, 7, 0.25);
    c.stroke();
    c.restore();
  };

  drawStone(-4, 2, 18, 0.2);
  drawStone(10, 6, 12, 1.1);
  drawStone(-10, 9, 9, -0.4);

  /* طحلب على الوجه الرطب */
  c.fillStyle = "rgba(72,118,74,0.45)";
  c.beginPath();
  c.ellipse(x - 10 + rnd() * 2, y + 6, 7, 3.5, -0.3, 0, Math.PI * 2);
  c.fill();
}

function drawCrystalCluster(c, x, y) {
  /* هالة إضاءة بنفسجية منعكسة على الأرض */
  const glow = c.createRadialGradient(x, y + 4, 2, x, y + 4, 38);
  glow.addColorStop(0, "rgba(167,139,250,0.28)");
  glow.addColorStop(1, "rgba(167,139,250,0)");
  c.fillStyle = glow;
  c.beginPath();
  c.arc(x, y + 4, 38, 0, Math.PI * 2);
  c.fill();

  /* قاعدة صخرية صغيرة */
  c.fillStyle = "rgba(5,8,12,0.46)";
  c.beginPath();
  c.ellipse(x + 5, y + 14, 22, 9, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#343a4d";
  polyPath(c, x, y + 10, 14, 6, 0.3);
  c.fill();

  /* بلورات متعددة الأوجه بانعكاس داخلي */
  const shard = (ox, oy, h, w, tilt, c1, c2) => {
    c.save();
    c.translate(x + ox, y + oy);
    c.rotate(tilt);
    /* الوجه الأيسر المضيء */
    c.fillStyle = c1;
    c.beginPath();
    c.moveTo(0, -h);
    c.lineTo(-w, -h * 0.2);
    c.lineTo(-w * 0.65, 6);
    c.lineTo(0, 8);
    c.closePath();
    c.fill();
    /* الوجه الأيمن المظلل */
    c.fillStyle = c2;
    c.beginPath();
    c.moveTo(0, -h);
    c.lineTo(w, -h * 0.2);
    c.lineTo(w * 0.65, 6);
    c.lineTo(0, 8);
    c.closePath();
    c.fill();
    /* لمعة زجاجية حادة */
    c.strokeStyle = "rgba(240,235,255,0.65)";
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(0, -h + 1);
    c.lineTo(-w * 0.25, -h * 0.25);
    c.lineTo(0, 6);
    c.stroke();
    c.restore();
  };

  shard(-12, 8, 22, 6.5, -0.32, "#9a7bf0", "#4f3296");
  shard(12, 9, 19, 6, 0.36, "#b497ff", "#5c3da6");
  shard(0, 6, 34, 8.5, 0.04, "#d2c2ff", "#6b47bf");
}

export function buildTerrainCanvas() {
  const cv = document.createElement("canvas");
  cv.width = W * DPR;
  cv.height = H * DPR;
  const c = cv.getContext("2d");
  c.setTransform(DPR, 0, 0, DPR, 0, 0);

  const rnd = seeded(1337);
  drawGroundBase(c, rnd);

  DECOR.forEach((d) => {
    const x = (d.c + 0.5) * CELL;
    const y = (d.r + 0.5) * CELL;
    if (d.t === "rock") drawRockFormation(c, x, y, rnd);
    else drawCrystalCluster(c, x, y);
  });

  return cv;
}
