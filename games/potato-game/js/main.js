import { Game } from './engine.js';
import { Renderer } from './renderer.js';
import { Sound } from './audio.js';
import { icon } from './assets.js';

const $ = id => document.getElementById(id);
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
function save(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Storage may be disabled. */ }
}

const config = await fetch(new URL('../data/config.json', import.meta.url)).then(r => r.json());
const game = new Game(config);
const canvas = $('game'), panel = $('panel');
const view = new Renderer(canvas,config);
const sound = new Sound(read('potato_mute') === '1');
const touch = matchMedia('(any-pointer: coarse)');
const input = {axis:0,target:null};
const held = new Set();
let pointer = null, labels, lang = read('hub_lang') === 'en' ? 'en' : 'ar';
let best = Number(read('potato_best')) || 0;
let noticeTime = 0, record = false, lastLives = -1;
let previous = performance.now(), remainder = 0;
const params = {
  limit:config.combo.limit, seconds:config.items.chili.duration, lives:config.player.maxLives,
  time:config.combo.seconds, step:config.combo.step
};
const format = str => str.replace(/\{(\w+)\}/g,(_,key)=>params[key]);
function label(id, text) {
  $(id).title = text;
  $(id).setAttribute('aria-label',text);
}

function audioLabel() {
  $('mute').innerHTML = icon(sound.muted ? 'silent' : 'sound');
  label('mute',sound.muted ? labels.unmute : labels.mute);
  $('mute').setAttribute('aria-pressed',String(sound.muted));
}

function localize() {
  labels = config.strings[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  canvas.setAttribute('aria-label',labels.goal);
  document.title = labels.title + ' · Potato Arcade';
  document.querySelectorAll('[data-label]').forEach(el => el.textContent = format(labels[el.dataset.label]));
  for(const id of ['hub','jump','pause','close']) label(id,labels[id]);
  label('lang',labels.switch);
  audioLabel();
  view.localize(labels,lang === 'ar');
  const list = $('rules').querySelector('ul');
  list.replaceChildren();
  const groups = [['potato','star'],['knife','fryer'],['chili'],['heart']];
  labels.rules.forEach((rule,i) => {
    const row = document.createElement('li'), images = document.createElement('div');
    groups[i].forEach(type=>view.stamp(images,type));
    row.append(images,format(rule));
    list.append(row);
  });
  lastLives = -1;
  noticeTime = 0;
  updateHud();
  resize();
}

function resize() {
  view.resize(game,touch.matches);
  input.target = null;
  $('rules').querySelector('.controls').textContent = $('tips').textContent = touch.matches ? labels.touch : labels.keys;
  $('jump').hidden = !touch.matches || game.mode !== 'playing';
  view.draw(game,0);
}

function meter(id, seconds, total, text) {
  const el = $(id);
  if(el.hidden !== (seconds <= 0)) el.hidden = seconds <= 0;
  if (el.hidden) return;
  const value = el.querySelector('b');
  if (value.textContent !== String(text)) value.textContent = text;
  el.querySelector('div').style.transform = 'scaleX(' + seconds/total + ')';
}

function updateHud() {
  const high = String(Math.max(best,game.score));
  const counter = $('best').querySelector('b');
  if (counter.textContent !== high || $('best').title !== labels.best + ' ' + high) {
    counter.textContent = high;
    label('best',labels.best + ' ' + high);
  }
  if ($('score').textContent !== String(game.score)) $('score').textContent = game.score;
  if ($('level').textContent !== String(game.level)) $('level').textContent = game.level;
  if(lastLives !== game.lives) {
    lastLives = game.lives;
    $('lives').replaceChildren();
    label('lives',labels.lives + ' ' + game.lives);
    for(let i=0;i<game.lives;i++) view.stamp($('lives'),'heart');
  }
  meter('combo',game.timer,config.combo.seconds,game.combo + ' ×' + game.multiplier);
  meter('fire',game.player.fire,config.items.chili.duration,Math.ceil(game.player.fire));
  $('notice').hidden = noticeTime <= 0;
}

function resetInput() {
  held.clear();
  input.axis = 0;
  pointer = input.target = null;
  remainder = 0;
}

function showState() {
  const mode = game.mode;
  $('stage').dataset.mode = mode;
  $('intro').hidden = mode !== 'menu';
  $('hud').hidden = mode === 'menu';
  $('pause').hidden = mode !== 'playing';
  $('jump').hidden = mode !== 'playing' || !touch.matches;
  resetInput();
  if (panel.open) panel.close();
  if (mode === 'paused') openPanel('pause');
  if (mode === 'over') {
    const rank = config.levels.rankScores.filter(min=>game.score>=min).length-1;
    $('rank').textContent = (record?labels.record+'  ':'') + labels.ranks[rank];
    $('points').textContent = game.score;
    $('record').textContent = best;
    $('caught').textContent = game.caught;
    $('peak').textContent = '×'+game.bestCombo;
    if (record) sound.play('win');
    openPanel('over');
  }
  updateHud();
  view.draw(game,0);
}

function openPanel(type) {
  panel.dataset.type = type;
  $('heading').textContent = labels[type];
  $('rules').hidden = type !== 'guide';
  $('results').hidden = type !== 'over';
  $('tips').hidden = $('restart').hidden = type !== 'pause';
  $('menu').hidden = type === 'guide';
  $('close').hidden = type === 'over';
  $('primary').querySelector('span').textContent = labels[
    type === 'guide' ? 'start' : type === 'pause' ? 'resume' : 'again'
  ];
  panel.showModal();
  $('primary').focus({preventScroll:true});
  panel.scrollTop = 0;
}

function start(mode = 'playing') {
  game.reset(mode);
  view.clear();
  record = false;
  noticeTime = 0;
  showState();
  previous = performance.now();
}

function pause() {
  if (game.mode === 'playing') game.pause();
  else if (game.mode === 'paused') game.resume();
  else return;
  showState();
  previous = performance.now();
}

function dismiss() {
  if(game.mode === 'paused') pause();
  else if(game.mode === 'over') start('menu');
  else panel.close();
}

function mute() {
  sound.toggle();
  save('potato_mute',sound.muted ? '1' : '0');
  audioLabel();
}

function action(id, fn) {
  $(id).addEventListener('click',() => {
    sound.unlock();
    if (id !== 'mute') sound.play('click');
    $(id).blur();
    fn();
  });
}
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
action('start',()=>start());
action('help',()=>openPanel('guide'));
action('primary',()=>game.mode==='paused' ? pause() : start());
action('menu',()=>start('menu'));
action('restart',()=>start());
action('close',dismiss);
action('pause',pause);
action('mute',mute);
action('lang',()=>{
  lang = lang === 'ar' ? 'en' : 'ar';
  save('hub_lang',lang);
  localize();
});
panel.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
window.addEventListener('pointerdown',()=>sound.unlock(),{capture:true,once:true});
window.addEventListener('keydown',()=>sound.unlock(),{capture:true,once:true});

function steer(e) {
  const rect = canvas.getBoundingClientRect();
  input.target = (e.clientX - rect.left) * game.width / rect.width;
}
canvas.addEventListener('pointerdown',e=>{
  if(game.mode !== 'playing' || pointer !== null) return;
  pointer = e.pointerId;
  canvas.setPointerCapture(pointer);
  steer(e);
});
canvas.addEventListener('pointermove',e=>{
  if(game.mode === 'playing' && (e.pointerType === 'mouse' || pointer === e.pointerId)) steer(e);
});
canvas.addEventListener('lostpointercapture',e=>{if(pointer===e.pointerId) pointer=null;});
canvas.addEventListener('dblclick',()=>game.jump());
$('jump').addEventListener('pointerdown',e=>{e.preventDefault();game.jump();});
$('jump').addEventListener('click',e=>{if(!e.detail) game.jump();});

function axis() {
  input.axis = Number(held.has('ArrowRight') || held.has('KeyD')) -
    Number(held.has('ArrowLeft') || held.has('KeyA'));
  input.target = null;
}
window.addEventListener('keydown',e=>{
  if(e.altKey || e.ctrlKey || e.metaKey) return;
  const key = e.code;
  if(key === 'KeyM' && !e.repeat) { mute(); return; }
  if(panel.open && key === 'Escape') return;
  if((key === 'KeyP' || key === 'Escape') && !e.repeat) { pause(); return; }
  if(panel.open || (e.target.closest('button,a') && ['Space','Enter'].includes(key))) return;
  if(['ArrowRight','ArrowLeft','KeyD','KeyA'].includes(key) && game.mode === 'playing') {
    e.preventDefault(); held.add(key); axis();
  }
  if(['Space','ArrowUp','KeyW','Enter'].includes(key)) {
    e.preventDefault();
    if(e.repeat) return;
    if(game.mode==='menu') start();
    else game.jump();
  }
});
window.addEventListener('keyup',e=>{if(held.delete(e.code)) axis();});
function autoPause() {
  if(game.mode==='playing') pause();
}
window.addEventListener('blur',autoPause);
document.addEventListener('visibilitychange',()=>{if(document.hidden) autoPause();});
window.addEventListener('resize',resize);
touch.addEventListener('change',resize);

function feedback(event) {
  sound.play(event.type,event.combo);
  view.effect(event);
  const message = {level:labels.up+' '+game.level, chili:labels.fire+' ×'+config.items.chili.multiplier,
    heart:labels.extra, hit:labels.hit, miss:labels.miss}[event.type];
  if(message) {
    $('notice').textContent = message;
    noticeTime = 1.15;
  }
  if(game.score>best) {
    record = true;
    best = game.score;
    save('potato_best',String(best));
  }
}

function frame(now) {
  const {step,maxFrame} = config.world;
  const dt = Math.max(0,Math.min(maxFrame,(now-previous)/1000));
  previous = now;
  const mode = game.mode;
  if(mode === 'playing' || mode === 'dying') {
    remainder += dt;
    while(remainder>=step) {
      game.update(step,input);
      remainder -= step;
    }
    noticeTime -= dt;
    game.events.forEach(feedback);
    game.events.length = 0;
    if(game.mode!==mode) showState();
    else updateHud();
    view.draw(game,dt);
  } else if(mode === 'menu' && !panel.open && !view.motion.matches) view.draw(game,dt);
  requestAnimationFrame(frame);
}

localize();
showState();
requestAnimationFrame(frame);
