import {
  CELL, TOTAL_WAVES, DIFFS, TOWERS, TOWER_KEYS, ENEMIES, ENEMY_KEYS, ABILITIES, icon
} from "./config.js";
import { S, diffKey, statsFor, upgradeCost, interestNow, nextWavePreview, fmt, loadBest } from "./state.js";
import { SND, audio } from "./audio.js";
import { burst, useAbility } from "./engine.js";
import { drawEnemy } from "./entities.js";

const $ = (id) => document.getElementById(id);

let bannerTimer = null;
let bestiaryCanvases = [];

export function banner(html, ms = 2500) {
  const b = $("banner");
  b.innerHTML = html;
  b.classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove("show"), ms);
}

export function refreshHUD() {
  $("hGold").textContent = fmt(S.gold);
  $("hInterest").textContent = fmt(interestNow());
  $("hLives").textContent = S.lives;
  $("hWave").textContent = S.wave + (S.endless ? " ∞" : `/${TOTAL_WAVES}`);

  const btn = $("startBtn");
  const pv = $("wavePreview");
  if (S.over || (S.won && !S.endless)) {
    btn.disabled = true;
    btn.textContent = S.over ? "انتهت" : "فزت!";
    pv.innerHTML = "";
  } else if (S.waveActive) {
    btn.disabled = true;
    btn.textContent = `باقي ${S.queue.length + S.enemies.length}`;
    pv.innerHTML = "";
  } else {
    btn.disabled = false;
    btn.textContent = `▶ الموجة ${S.wave + 1}`;
    const entries = nextWavePreview();
    pv.innerHTML = entries
      .map(([k, cnt]) => {
        const d = ENEMIES[k];
        return `<span class="wp-chip${d.boss ? " boss" : ""}"><i class="wp-dot" style="background:${d.color}"></i>${cnt}× ${d.name.split(" ")[0]}</span>`;
      })
      .join("");
  }
}

export function buildDock(onChange) {
  const dock = $("dock");
  const towersHtml = TOWER_KEYS.map((k, i) => {
    const d = TOWERS[k];
    return (
      `<button type="button" class="t-btn" data-type="${k}" title="${d.special}">` +
      `<span class="hot">${i + 1}</span>` +
      `<span class="ico" style="background:${d.dark}">${icon(k, d.color)}</span>` +
      `<span class="nm">${d.short}</span>` +
      `<span class="cost">${d.cost}◆</span>` +
      `</button>`
    );
  }).join("");

  const absHtml = Object.keys(ABILITIES).map((k) => {
    const a = ABILITIES[k];
    return (
      `<button type="button" class="ab-btn" data-ab="${k}" title="${a.fullName}: ${a.desc}">` +
      `${icon(k, a.color)}<span>${a.name}</span><span class="cd"></span></button>`
    );
  }).join("");

  dock.innerHTML = towersHtml + '<span class="dock-sep"></span>' + absHtml;

  dock.querySelectorAll(".t-btn").forEach((b) => {
    b.onclick = () => {
      S.shop = b.dataset.type;
      S.selected = null;
      audio();
      onChange();
    };
  });
  dock.querySelectorAll(".ab-btn").forEach((b) => {
    b.onclick = () => {
      audio();
      useAbility(b.dataset.ab);
    };
  });
}

export function refreshDock() {
  const dock = $("dock");
  dock.querySelectorAll(".t-btn").forEach((b) => {
    b.classList.toggle("sel", b.dataset.type === S.shop && !S.selected);
    b.classList.toggle("cant", S.gold < TOWERS[b.dataset.type].cost);
  });
  dock.querySelectorAll(".ab-btn").forEach((b) => {
    const cd = S.cooldowns[b.dataset.ab];
    b.classList.toggle("cooling", cd > 0);
    b.querySelector(".cd").textContent = cd > 0 ? Math.ceil(cd) : "";
  });
}

export function refreshSelected() {
  const p = $("selCard");
  const t = S.selected;
  if (!t) {
    p.classList.remove("show");
    return;
  }
  p.classList.add("show");
  const d = TOWERS[t.type];
  const st = statsFor(t.type, t.lvl);
  const next = t.lvl < 4 ? statsFor(t.type, t.lvl + 1) : null;
  const cost = upgradeCost(t);

  const statsHtml = d.income
    ? `<div><b>+${st.income}${next ? ` <span class="up">→${next.income}</span>` : ""}</b><span>دهب/موجة</span></div>` +
      `<div><b>${t.invested}</b><span>مدفوع</span></div>` +
      `<div><b>${t.lvl}/4</b><span>مستوى</span></div>`
    : `<div><b>${st.dmg}${next ? ` <span class="up">→${next.dmg}</span>` : ""}</b><span>ضرر</span></div>` +
      `<div><b>${(st.range / CELL).toFixed(1)}</b><span>مدى</span></div>` +
      `<div><b>${st.rate}/ث</b><span>سرعة</span></div>`;

  const modes = [["first", "الأول"], ["strong", "الأقوى"], ["close", "الأقرب"]];
  p.innerHTML =
    `<div class="sel-top">` +
      `<span class="ico" style="background:${d.dark}">${icon(t.type, d.color)}</span>` +
      `<div><div class="nm">${d.name}</div>` +
      `<div class="sel-sub">${d.special.split(".")[0]}</div>` +
      `<div class="pips">${[1, 2, 3, 4].map((i) => `<i class="${i <= t.lvl ? "on" : ""}"></i>`).join("")}</div></div>` +
      `<button type="button" class="sel-close" id="selClose">✕</button>` +
    `</div>` +
    `<div class="sel-stats">${statsHtml}</div>` +
    (d.income
      ? ""
      : `<div class="modes" id="modeSeg">${modes.map(([m, label]) => `<button type="button" data-mode="${m}" class="${t.mode === m ? "on" : ""}">${label}</button>`).join("")}</div>`) +
    `<div class="sel-btns">` +
      (cost
        ? `<button type="button" class="up-btn" id="upBtn" ${S.gold < cost ? "disabled" : ""}>طوّر ${cost} ◆</button>`
        : `<button type="button" class="up-btn" disabled>أقصى مستوى</button>`) +
      `<button type="button" class="sell-btn" id="sellBtn">بيع +${Math.floor(t.invested * 0.7)}</button>` +
    `</div>`;

  $("selClose").onclick = () => { S.selected = null; refreshAll(); };
  const seg = $("modeSeg");
  if (seg) {
    Array.from(seg.children).forEach((b) => {
      b.onclick = () => { t.mode = b.dataset.mode; refreshSelected(); };
    });
  }
  const up = $("upBtn");
  if (up) {
    up.onclick = () => {
      const c2 = upgradeCost(t);
      if (!c2 || S.gold < c2) return;
      S.gold -= c2;
      t.invested += c2;
      t.lvl++;
      SND.upgrade();
      burst(t.x, t.y - 12, "#fde047", 20, 145);
      refreshAll();
    };
  }
  $("sellBtn").onclick = () => {
    S.gold += Math.floor(t.invested * 0.7);
    S.towers = S.towers.filter((o) => o !== t);
    S.selected = null;
    SND.coin();
    refreshAll();
  };
}

export function refreshAll() {
  refreshHUD();
  refreshDock();
  refreshSelected();
  refreshBestLine();
}

export function refreshBestLine() {
  const b = loadBest();
  const el = $("bestLine");
  if (b.score > 0) {
    el.textContent = `أعلى رقم مسجّل: ${fmt(b.score)} نقطة · موجة ${b.wave}${b.diff ? ` (${b.diff})` : ""}`;
    el.classList.add("show");
  } else {
    el.classList.remove("show");
  }
}

export function showOverlay(won, onRestart) {
  const o = $("overlay");
  o.innerHTML =
    `<div class="m-card">` +
      `<h2>${won ? "🏆 سَديم انتصرت!" : "💔 المدينة وقعت"}</h2>` +
      `<p>${won ? "عدّيت الـ30 موجة كلهم! تكمل في اللانهائي؟" : `وصلت للموجة ${S.wave} على صعوبة ${DIFFS[diffKey].name}`}</p>` +
      `<div class="m-stats">` +
        `<div><b>${fmt(S.score)}</b><span>النقاط</span></div>` +
        `<div><b>${fmt(S.stats.kills)}</b><span>قتل</span></div>` +
        `<div><b>${S.stats.perfect}</b><span>موجة نظيفة</span></div>` +
      `</div>` +
      (won ? '<button type="button" class="primary-btn" id="endlessBtn">كمّل لانهائي ∞</button>' : "") +
      `<button type="button" class="${won ? "secondary-btn" : "primary-btn"}" id="againBtn">العب من الأول</button>` +
    `</div>`;
  o.className = "show";
  $("againBtn").onclick = () => onRestart(diffKey);
  const eb = $("endlessBtn");
  if (eb) eb.onclick = () => { S.endless = true; o.className = ""; refreshAll(); };
}

export function buildGuides() {
  const bg = $("bestiaryGrid");
  bestiaryCanvases = [];
  bg.innerHTML = ENEMY_KEYS.map((k) => {
    const d = ENEMIES[k];
    return (
      `<div class="b-item">` +
        `<canvas class="b-cv" width="112" height="112" data-ek="${k}"></canvas>` +
        `<div class="b-meta">` +
          `<div class="b-name">${d.name} <span class="b-tag">${d.tag}</span></div>` +
          `<div class="b-stats">❤ ${d.hp} · ⚡ ${d.speed} · ◆ ${d.reward} · موجة ${d.from}+</div>` +
          `<div class="b-desc">${d.trait}</div>` +
        `</div>` +
      `</div>`
    );
  }).join("");

  bg.querySelectorAll("canvas.b-cv").forEach((cv) => {
    bestiaryCanvases.push({
      cv, ctx: cv.getContext("2d"), key: cv.dataset.ek
    });
  });

  $("towerGuide").innerHTML = TOWER_KEYS.map((k) => {
    const d = TOWERS[k];
    const info = d.income
      ? `دخل: +${d.income}/موجة · تكلفة: ${d.cost}◆`
      : `ضرر: ${d.dmg} · مدى: ${(d.range / CELL).toFixed(1)} · ${d.air ? "بري/جوي" : "بري فقط"} · ${d.cost}◆`;
    return (
      `<div class="tg-item">` +
        `<span class="tg-ico" style="background:${d.dark}">${icon(k, d.color)}</span>` +
        `<div class="b-meta">` +
          `<div class="b-name">${d.name}</div>` +
          `<div class="b-stats">${info}</div>` +
          `<div class="b-desc">${d.special}</div>` +
        `</div>` +
      `</div>`
    );
  }).join("");
}

export function renderBestiaryPreviews(now) {
  if (!$("modal").classList.contains("show")) return;
  bestiaryCanvases.forEach(({ ctx, key }) => {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 56, 56);
    const d = ENEMIES[key];
    ctx.save();
    ctx.translate(28, key === "boss" ? 33 : 29);
    const scale = key === "boss" ? 0.68 : 1.0;
    ctx.scale(scale, scale);
    drawEnemy(
      ctx,
      { type: key, def: d, hp: d.hp, maxHp: d.hp, x: 0, y: 0, ang: 0, wob: 0.4, flash: 0, slowT: 0 },
      now,
      { preview: true }
    );
    ctx.restore();
  });
}

export function openModal(tab = "settings") {
  $("modal").classList.add("show");
  setModalTab(tab);
}

export function closeModal() {
  $("modal").classList.remove("show");
}

export function setModalTab(tab) {
  $("modal").querySelectorAll(".tab-btn").forEach((b) => {
    b.classList.toggle("on", b.dataset.tab === tab);
  });
  $("modal").querySelectorAll(".tab-panel").forEach((p) => {
    p.classList.toggle("show", p.dataset.panel === tab);
  });
}

export function buildDifficultyRow(onPick) {
  const row = $("diffRow");
  row.innerHTML = Object.keys(DIFFS).map((k) => `<button type="button" data-diff="${k}">${DIFFS[k].name}</button>`).join("");
  const sync = () => {
    Array.from(row.children).forEach((b) => b.classList.toggle("on", b.dataset.diff === diffKey));
  };
  Array.from(row.children).forEach((b) => {
    b.onclick = () => {
      onPick(b.dataset.diff);
      sync();
      closeModal();
    };
  });
  sync();
}
