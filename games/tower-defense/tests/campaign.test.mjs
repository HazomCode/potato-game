// Run with Node 22+ using node --test games/tower-defense/tests/campaign.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { TOWER_KEYS, ENEMY_KEYS, waveComp, seeded } from "../js/config.js?v=front2";
import { MAPS, map, center, posAt, pathLength, sectorFor } from "../js/maps.js?v=front2";
import { S, createState, buildTower, canBuild, redeploy, restorePlan, savePlan } from "../js/state.js?v=front2";
import { damage, spawn, update, startWave, continueEndless, useAbility } from "../js/engine.js?v=front2";
import { setSoundOn } from "../js/audio.js?v=front2";

const store = new Map();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: { getItem: k => store.get(k) || null, setItem: (k, v) => store.set(k, v) }
});
setSoundOn(false);

test("all maps keep an entire upgraded arsenal clear of the route and obstacles", () => {
  createState("normal");
  S.gold = 8000;
  for (const [c, r] of map.pads) if (canBuild(c, r)) buildTower("archer", c, r);
  S.towers[0].lvl = 4;
  for (const i of [0, 1, 2, 3, 4, 5, 6, 0]) {
    redeploy(i);
    assert.equal(map.pads.length, 22);
    assert.equal(S.towers.length, 22);
    assert.equal(S.towers[0].lvl, 4);
    assert.equal(new Set(S.towers.map(t => t.c + "," + t.r)).size, 22);
    const points = [...map.pads, ...map.crates];
    assert.equal(new Set(points.map(String)).size, points.length);
    for (const pt of points) {
      const { x, y } = center(pt);
      for (let d = 0; d < pathLength; d += 8) {
        const p = posAt(d);
        assert.ok(Math.hypot(x - p.x, y - p.y) >= 59, map.id);
      }
    }
  }
});

test("an interrupted wave restores the last plan, never partial rewards", () => {
  createState("hard", 3);
  S.towers[1].mode = "strong";
  const gold = S.gold;
  startWave();
  update(0.2);
  S.gold += 100;
  savePlan();
  assert.ok(restorePlan());
  assert.equal(S.gold, gold);
  assert.equal(S.wave, 0);
  assert.equal(S.waveActive, false);
  assert.equal(S.towers[1].mode, "strong");
  assert.equal(S.speed, 3);
});

test("armour, heat, jamming, slow resistance, anti-air targeting and EMP", () => {
  createState("normal");
  S.towers = []; S.gold = 1000;
  const flak = buildTower("flak", 3, 4);
  const fire = buildTower("flame", 4, 2);
  const jammer = spawn("jammer", 174);
  const jet = spawn("jet", 175);
  const dozer = spawn("dozer", 177);
  damage(dozer, 10, { slow: 0.6 });
  assert.equal(dozer.slowT, 0);
  assert.equal(dozer.hp, dozer.maxHp - 6.9);
  update(0.02);
  assert.equal(flak.target, jet);
  assert.ok(fire.jammed);
  assert.ok(jammer.burnT > 0);
  assert.equal(jet.burnT, 0);
  S.waveActive = true;
  useAbility("freeze");
  const before = jammer.dist;
  update(0.02);
  assert.equal(jammer.dist, before);
  assert.equal(fire.jammed, false);
  S.paused = true;
  const time = S.time;
  update(1);
  assert.equal(S.time, time);
});

test("loss stops the wave and retry restores base health", () => {
  createState("normal");
  startWave();
  S.lives = 1;
  spawn("armored", pathLength - 2);
  update(0.02);
  assert.ok(S.over && !S.waveActive);
  assert.ok(restorePlan());
  assert.equal(S.lives, 20);
});

test("simulate all thirty-five waves, victory, endless and checkpoint reload", t => {
  const random = Math.random;
  t.after(() => { Math.random = random; });
  Math.random = seeded(47);
  createState("easy");
  // A full board isolates campaign progression from the player's purchase order.
  S.gold = 10000;
  const layout = TOWER_KEYS.filter(k => k !== "mine");
  for (const [c, r] of map.pads) {
    if (canBuild(c, r)) buildTower(layout[S.towers.length % layout.length], c, r);
  }
  S.towers.forEach(t => { t.lvl = 4; });
  const seen = new Set();
  for (let w = 1; w <= 36; w++) {
    assert.equal(map, MAPS[sectorFor(w)]);
    startWave();
    assert.deepEqual(S.queue, waveComp(w));
    S.queue.forEach(k => seen.add(k));
    for (let ticks = 0; ticks < 6000 && S.waveActive; ticks++) {
      if (S.enemies.length > 12) useAbility("overdrive");
      update(0.025);
    }
    assert.ok(!S.waveActive && !S.over, "wave " + w);
    assert.equal(S.wave, w);
    if (w === 35) {
      assert.ok(S.won && restorePlan() && S.won);
      continueEndless();
      assert.ok(S.endless);
    }
    assert.ok(restorePlan());
    assert.equal(S.wave, w);
  }
  assert.ok(S.endless && S.stats.bosses === 4);
  assert.deepEqual([...seen].sort(), ENEMY_KEYS.filter(k => k !== "mini").sort());
});
