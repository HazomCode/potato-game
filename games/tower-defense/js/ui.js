import { DIFFS, TOWERS, TOWER_KEYS, ENEMIES, ENEMY_KEYS, ABILITIES } from "./config.js?v=front2";
import { CELL, W, H, TOTAL_WAVES, SECTOR_WAVES, MAPS, map, center } from "./maps.js?v=front2";
import { S, diffKey, statsFor, upgradeCost, interestNow, nextWavePreview, fmt, loadBest, savePlan } from "./state.js?v=front2";
import { SND, audio, isSoundOn } from "./audio.js?v=front2";
import { burst, useAbility, continueEndless } from "./engine.js?v=front2";
import { icon, picture } from "./icons.js?v=front2";
import { BASE_DATA } from "./art-data.js?v=front2";

export const $ = id => document.getElementById(id);
let bannerTimer, previewKey;

export function banner(html, ms = 2300) {
  const b = $("banner");
  b.innerHTML = html;
  b.classList.add("show");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove("show"), ms);
}

function label(id, value) {
  if ($(id).textContent !== String(value)) $(id).textContent = value;
}

export function refreshHUD() {
  const n = S.wave + (S.waveActive || S.over || (S.won && !S.endless) ? 0 : 1);
  label("hGold", fmt(S.gold));
  label("hInterest", "+" + fmt(interestNow()));
  label("hLives", S.lives);
  label("hWave", n + (S.endless ? " / ∞" : " / " + TOTAL_WAVES));
  label("hScore", fmt(S.score));
  label("mapName", map.name);
  label("speedBtn", S.speed + "×");
  const key = [S.sector, n, S.waveActive, S.paused, S.over, S.endless].join("/");
  if (previewKey !== key) {
    previewKey = key;
    $("route").innerHTML = MAPS.map((m, i) => `<i class="${i <= S.sector ? "lit" : ""}"></i>`).join("");
    $("mapBtn").ariaLabel = `${map.name}، الخريطة ${S.sector + 1} من ${MAPS.length}، اعرض الحملة`;
    $("startBtn").disabled = S.waveActive && !S.paused;
    $("startBtn").innerHTML = S.paused ? icon("play") + "كمّل اللعب" :
      S.waveActive ? '<span id="remaining"></span>' : icon("play") + "ابدأ الموجة " + n;
    const list = S.waveActive ? [] : nextWavePreview();
    $("wavePreview").classList.remove("boss");
    $("wavePreview").innerHTML = S.waveActive
      ? '<strong>تقدّم الموجة</strong><progress id="progress" max="1" value="0"></progress>'
      : '<strong>القادم</strong><span class="group">' + list.map(([k, count]) =>
          `<span class="chip" title="${ENEMIES[k].name} × ${count}">${picture(ENEMIES[k].sprite)}${count}</span>`
        ).join("") + '</span>';
  }
  if (S.waveActive) {
    const boss = S.enemies.find(e => !e.dead && e.def.boss);
    const title = $("wavePreview").firstElementChild;
    const message = boss ? boss.def.name + " " + Math.ceil(100 * boss.hp / boss.maxHp) + "٪" : "تقدّم الموجة";
    if (title.textContent !== message) title.textContent = message;
    $("wavePreview").classList.toggle("boss", Boolean(boss));
    const remaining = S.queue.length + S.enemies.filter(e => !e.dead).length;
    if ($("remaining")) label("remaining", `باقي ${remaining}`);
    $("progress").value = boss ? boss.hp / boss.maxHp : Math.max(0, 1 - remaining / S.waveSize);
  }
}

export function selectWeapon(key) {
  S.shop = key;
  S.selected = null;
  S.moving = false;
  refreshAll();
}

function buildDock() {
  $("dock").innerHTML = TOWER_KEYS.map((k, i) => {
    const d = TOWERS[k];
    return `<button class="weapon" data-type="${k}" title="${d.special}" style="--accent:${d.color}">
      <span class="hot">${i + 1}</span>${picture(d.sprite)}
      <span class="name">${d.short}</span><span class="cost">${icon("coin")}${d.cost}</span>
    </button>`;
  }).join("");
  $("dock").querySelectorAll("button").forEach(b => {
    b.onclick = () => { audio(); selectWeapon(b.dataset.type); };
  });
  $("abilities").innerHTML = Object.entries(ABILITIES).map(([key, a]) =>
    `<button data-ab="${key}" title="${a.desc}" style="--accent:${a.color}">
      ${icon(key)}<span>${a.name}</span><b></b></button>`).join("");
  for (const b of $("abilities").children) {
    b.onclick = () => {
      audio();
      if (!S.waveActive || S.paused) return banner(ABILITIES[b.dataset.ab].desc + " أثناء القتال");
      useAbility(b.dataset.ab);
    };
  }
}

export function refreshDock() {
  for (const b of $("dock").children) {
    b.classList.toggle("cant", S.gold < TOWERS[b.dataset.type].cost);
  }
  for (const b of $("abilities").children) {
    const cd = S.cooldowns[b.dataset.ab];
    b.disabled = cd > 0;
    const timer = cd > 0 ? String(Math.ceil(cd)) : "";
    if (b.lastElementChild.textContent !== timer) b.lastElementChild.textContent = timer;
  }
  if (S.selected && $("upBtn")) $("upBtn").disabled = S.gold < (upgradeCost(S.selected) || Infinity);
}

function selectedCard() {
  const t = S.selected;
  const card = $("selCard");
  $("shop").hidden = Boolean(t);
  card.hidden = !t;
  if (!t) { card.replaceChildren(); return; }
  const d = TOWERS[t.type], st = statsFor(t.type, t.lvl);
  const next = t.lvl < 4 ? statsFor(t.type, t.lvl + 1) : null;
  const cost = upgradeCost(t);
  const modes = [["first", "الأول"], ["strong", "الأقوى"], ["close", "الأقرب"]];
  const stat = (title, value) => `<div>${title}<b dir="ltr">${value}</b></div>`;
  const progress = key => st[key] + (next ? " → " + next[key] : "");
  card.innerHTML = `
    <div class="section-head">
      <h2>${d.name}</h2>
      <button id="selClose" class="close" aria-label="الرجوع للترسانة">${icon("close")}</button>
    </div>
    <div class="inspect">${picture(d.sprite)}<div><strong>المستوى <b dir="ltr">${t.lvl} / 4</b></strong><p>${d.special}</p></div></div>
    <div class="values">${d.income ? stat("دخل الموجة", progress("income")) + stat("التكلفة", t.invested)
      : stat("الضرر", progress("dmg")) + stat("المدى", (st.range / CELL).toFixed(1)) + stat("طلقة / ث", st.rate)}</div>
    ${d.income ? "" : `<div class="modes">${modes.map(([m, title]) =>
      `<button data-mode="${m}" class="${t.mode === m ? "on" : ""}">${title}</button>`).join("")}</div>`}
    <button id="upBtn" class="primary-btn" ${!cost || cost > S.gold ? "disabled" : ""}>
      ${cost ? "تطوير " + cost + " " + icon("coin") : "أقصى مستوى"}</button>
    <div class="actions">
      ${S.waveActive ? "" : `<button id="moveBtn">${icon("move")} ${S.moving ? "إلغاء النقل" : "نقل"}</button>`}
      <button id="sellBtn">بيع +${Math.floor(t.invested * 0.7)}</button>
    </div>`;
  $("selClose").onclick = () => selectWeapon(S.shop);
  card.querySelectorAll("[data-mode]").forEach(b => {
    b.onclick = () => { t.mode = b.dataset.mode; savePlan(); selectedCard(); };
  });
  $("upBtn").onclick = () => {
    if (!cost || cost > S.gold) return;
    S.gold -= cost; t.invested += cost; t.lvl++;
    SND.upgrade(); burst(t.x, t.y - 10, "#ffe28d", 18);
    savePlan(); refreshAll();
  };
  $("sellBtn").onclick = () => {
    S.gold += Math.floor(t.invested * 0.7);
    S.towers.splice(S.towers.indexOf(t), 1);
    SND.coin(); savePlan(); selectWeapon(S.shop);
  };
  if ($("moveBtn")) $("moveBtn").onclick = () => { S.moving = !S.moving; refreshAll(); };
}

export function refreshAll() {
  refreshHUD();
  selectedCard();
  for (const b of $("dock").children) b.setAttribute("aria-pressed", String(b.dataset.type === S.shop));
  $("pausedTag").hidden = !S.paused;
  $("pauseBtn").innerHTML = icon(S.paused ? "play" : "pause");
  $("pauseBtn").ariaLabel = S.paused ? "كمّل اللعب" : "إيقاف مؤقت";
  $("pauseBtn").title = $("pauseBtn").ariaLabel + " (P)";
  $("soundBtn").innerHTML = icon(isSoundOn() ? "sound" : "mute");
  $("soundBtn").setAttribute("aria-pressed", String(isSoundOn()));
  const d = TOWERS[S.shop];
  $("hint").innerHTML = S.moving ? "اختار منصة فاضية أو برج لتبديل المكان" :
    S.selected ? "" : S.waveActive ? "" :
    `<b>${d.name}</b> <span></span> اضغط على علامة <em>+</em> للبناء`;
  refreshDock();
}

export function showOverlay(won, reset) {
  const o = $("overlay");
  o.innerHTML = `<div class="result">
    ${picture(won ? 9 : 10)}
    <h2>${won ? "انتصار! أمّنت الجبهات السبع" : "القاعدة سقطت"}</h2>
    <p>الموجة ${S.wave} · ${DIFFS[diffKey].name}</p>
    <div class="values"><div>النقاط<b>${fmt(S.score)}</b></div>
    <div>الأعداء المدمّرة<b>${S.stats.kills}</b></div><div>موجات مثالية<b>${S.stats.perfect}</b></div></div>
    <button class="primary-btn" id="continueBtn">${won ? "كمّل في الوضع اللانهائي" : "أعد المحاولة من آخر حفظ"}</button>
    <button class="secondary-btn" id="againBtn">العب من الأول</button>
    <a href="../../index.html">الرجوع للألعاب</a></div>`;
  $("againBtn").onclick = () => reset(diffKey);
  $("continueBtn").onclick = () => {
    o.close();
    if (won) continueEndless();
    else reset(diffKey, true);
  };
  o.showModal();
}

function guideItem(d, stats, desc, tag = "") {
  return `<div class="entry">${picture(d.sprite)}<div>
    <strong>${d.name}</strong> <small>${tag}</small><div class="data">${stats}</div>
    <p>${desc}</p></div></div>`;
}

function buildGuides() {
  $("bestiaryGrid").innerHTML = ENEMY_KEYS.map(k => {
    const d = ENEMIES[k];
    return guideItem(d, `صحة ${d.hp} · سرعة ${d.speed} · موجة ${d.from}`, d.trait, d.tag);
  }).join("");
  $("towerGuide").innerHTML = TOWER_KEYS.map(k => {
    const d = TOWERS[k];
    const stats = d.income ? "دخل " + d.income + " في الموجة" : `ضرر ${d.dmg} · مدى ${(d.range / CELL).toFixed(1)} · ${d.airOnly ? "جوي" : d.air ? "بري وجوي" : "بري"}`;
    return guideItem(d, stats, d.special, d.cost + " ◆");
  }).join("") + Object.entries(ABILITIES).map(([key, d]) =>
    `<div class="entry"><i style="color:${d.color}">${icon(key)}</i><div><strong>${d.name}</strong>
    <div class="data">تجهيز ${d.cd} ثانية</div><p>${d.desc}</p></div></div>`).join("");
}

function routePreview(m) {
  const points = m.route.map(center);
  const coords = points.map(p => p.x + "," + p.y).join(" ");
  const dots = m.pads.map(center).map(p =>
    `<circle cx="${p.x}" cy="${p.y}" r="14" fill="#f7e8c6" stroke="#2e322f" stroke-width="6"/>`).join("");
  return `<div class="route-preview">
    <img src="${m.id === "base" ? BASE_DATA : "art/" + m.id + ".webp"}" alt="">
    <svg viewBox="0 0 ${W} ${H}" stroke-linejoin="round" fill="none" aria-hidden="true">
      <polyline points="${coords}" stroke="#2b241dee" stroke-width="50"/>
      <polyline points="${coords}" stroke="${m.road}" stroke-width="40"/>
      <polyline points="${coords}" stroke="#fce7a8" stroke-width="6" stroke-dasharray="18 14"/>
      ${dots}
      <circle cx="${points[0].x}" cy="${points[0].y}" r="26" fill="#f23c28" stroke="#fff" stroke-width="5"/>
      <circle cx="${points.at(-1).x}" cy="${points.at(-1).y}" r="26" fill="#1783f6" stroke="#fff" stroke-width="5"/>
    </svg>
  </div>`;
}

export function openModal(tab = "settings") {
  const best = loadBest();
  $("bestLine").textContent = `أعلى نتيجة  •  ${fmt(best.score)} نقطة  •  الموجة ${best.wave}${best.diff ? "  •  " + best.diff : ""}`;
  $("mapsGuide").innerHTML = MAPS.map((m, i) =>
    `<div class="location ${S.sector === i ? "here" : ""}">
    ${routePreview(m)}<div><strong>${i + 1} · ${m.name}</strong>
    <p>${i === S.sector ? "الموقع الحالي" : "الموجات"} <b dir="ltr">${i * SECTOR_WAVES + 1} – ${(i + 1) * SECTOR_WAVES}</b></p></div></div>`).join("");
  for (const b of $("diffRow").children) b.classList.toggle("on", b.dataset.diff === diffKey);
  setTab(tab);
  $("modal").showModal();
}

function setTab(tab) {
  document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  document.querySelectorAll("[data-panel]").forEach(p => { p.hidden = p.dataset.panel !== tab; });
  $("modal").scrollTop = 0;
}

export function initUI(reset) {
  document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icon(el.dataset.icon); });
  buildDock();
  buildGuides();
  $("mapBtn").onclick = () => openModal("maps");
  $("guideBtn").onclick = () => openModal("towers");
  $("wavePreview").onclick = () => openModal("bestiary");
  $("infoBtn").onclick = () => openModal();
  $("modalX").onclick = $("modalClose").onclick = () => $("modal").close();
  $("overlay").oncancel = e => e.preventDefault();
  document.querySelectorAll("[data-tab]").forEach(b => { b.onclick = () => setTab(b.dataset.tab); });
  const restart = dk => {
    if (!confirm("تبدأ جولة جديدة على " + DIFFS[dk].name + "؟ ده هيمسح تقدّم الجولة الحالية.")) return;
    $("modal").close();
    reset(dk);
  };
  $("restartBtn").onclick = () => restart(diffKey);
  $("diffRow").innerHTML = Object.keys(DIFFS).map(k => `<button data-diff="${k}">${DIFFS[k].name}</button>`).join("");
  for (const b of $("diffRow").children) b.onclick = () => { if (b.dataset.diff !== diffKey) restart(b.dataset.diff); };
}
