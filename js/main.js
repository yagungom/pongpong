// 퐁퐁! 풍선 띄우기 — 화면 흐름 (첫 화면 → 사람 수 → 카메라 준비 → 3·2·1 → 놀기 → 결과)
import { Game, STAGES } from './game.js';
import { Camera } from './camera.js';
import { unlockAudio, sound, sfx } from './audio.js';
import { speech } from './speech.js';
import { LINES } from './lines.js';
import * as fs from './fullscreen.js';
import { wantsPractice, askPractice } from './coach.js';
import { startLearn, KEY as LEARN } from './learn.js';
import { ART, loadArt } from './sprites.js';
import { bgPicker } from './bg-pick.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem(`pong.${k}`); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`pong.${k}`, JSON.stringify(v)); } catch { /* noop */ } },
};

const camera = new Camera({ onStatus: (t) => setLobbyMsg(t) });
const game = new Game($('#game'), { camera, onEvent });
if (camera.fake) window.__g = game; // 시험용
game.showVideo = store.get('video', true);

let screen = 'title', back = 'title';
let mode = 'camera';                 // camera | touch
let people = store.get('people', 2);
let seats = store.get('seats', [false, false, false, false]); // true = 아이 자리
let phoneKid = store.get('phoneKid', false);

function show(name) {
  for (const s of $$('.screen')) s.classList.toggle('on', s.id === `scr-${name}`);
  screen = name;
  document.body.dataset.screen = name;
}

// ───────── 첫 화면 ─────────
function toTitle() {
  camera.stop();
  game.attract();
  show('title');
  const bc = store.get('best.camera', 0), bp = store.get('best.touch', 0);
  const parts = [];
  if (bc) parts.push(`카메라 최고 ${bc}번`);
  if (bp) parts.push(`폰 최고 ${bp}번`);
  $('#best-line').textContent = parts.join(' · ');
}

function firstTouch() { unlockAudio(); speech.unlock(); }
addEventListener('pointerdown', firstTouch, { capture: true });

$('#btn-cam').addEventListener('click', () => { mode = 'camera'; renderSetup(); show('setup'); });
$('#btn-phone').addEventListener('click', () => { mode = 'touch'; renderPhone(); show('phone'); });
$('#btn-help').addEventListener('click', () => { back = screen; show('help'); });
$('#btn-settings').addEventListener('click', () => { back = screen; renderSettings(); show('settings'); });
$('#btn-practice').addEventListener('click', () => { askPractice(); toTitle(); toast('카메라나 폰을 고르면 따라 하기부터 시작해요'); });
for (const b of $$('[data-close]')) b.addEventListener('click', () => show(back));
for (const b of $$('[data-back]')) b.addEventListener('click', () => show('title'));

// ───────── 어느 배경부터 할지 (사람 수·난이도를 정한 다음) ─────────
let place = 0;
const places = bgPicker($('#scr-place'), STAGES.map((s, i) => ({
  name: s.name, img: `assets/bg/${s.key}.webp`, thumb: `assets/bg/thumb/${s.key}.webp`,
  pics: () => [0, 1, 2].map((k) => ART.balloons?.[(i + k) % 5]?.cv).filter(Boolean),
})), {
  title: '어느 배경부터 할까요?', note: '배경만 달라요. 스무 번 칠 때마다 다음 배경으로 가요',
  onPick: (i) => { place = i; places.render(i); },
  onBack: () => { places.stop(); show(mode === 'camera' ? 'setup' : 'phone'); },
  onGo: () => { places.stop(); if (mode === 'camera') startCamera(); else startPhone(); },
});
function openPlace() { show('place'); places.render(place, true); }

// ───────── 카메라: 몇 명 + 아이 자리 ─────────
function renderSetup() {
  for (const b of $$('#count-row .seg-btn')) b.setAttribute('aria-checked', String(+b.dataset.n === people));
  const box = $('#seats');
  box.replaceChildren();
  for (let i = 0; i < people; i++) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `seat seat-${i}${seats[i] ? ' kid' : ''}`;
    const t = document.createElement('span'); t.textContent = `${i + 1}번 자리`;
    const s = document.createElement('small'); s.textContent = seats[i] ? '아이' : '어른';
    b.append(t, s);
    b.setAttribute('aria-pressed', String(seats[i]));
    b.addEventListener('click', () => { seats[i] = !seats[i]; store.set('seats', seats); renderSetup(); });
    box.append(b);
  }
}
for (const b of $$('#count-row .seg-btn')) b.addEventListener('click', () => { people = +b.dataset.n; store.set('people', people); renderSetup(); });

$('#btn-camon').addEventListener('click', openPlace);
async function startCamera() {
  const zones = seats.slice(0, people).map((kid) => ({ kid }));
  game.setup({ input: 'camera', zones, place });
  show('lobby');
  setLobbyMsg('카메라 켜는 중…');
  try {
    await camera.start();
    game.lobby();
    setLobbyMsg('');
  } catch (e) {
    console.warn(e);
    const denied = e?.name === 'NotAllowedError' || e?.name === 'SecurityError';
    toast(denied ? '카메라 사용을 허락해 주세요. 주소창 옆 자물쇠에서 바꿀 수 있어요.' : '카메라를 켤 수 없어요. 폰으로 해 볼까요?');
    camera.stop();
    show('setup');
  }
}

function setLobbyMsg(t) {
  if (screen !== 'lobby') return;
  const n = people;
  $('#lobby-msg').textContent = t || (n === 1 ? '매트 위에 서요' : '자기 색 자리에 한 명씩 서요');
}

$('#btn-lobby-back').addEventListener('click', () => { camera.stop(); game.stop(); renderSetup(); show('setup'); });
$('#btn-lobby-go').addEventListener('click', () => startPlay());
$('#btn-flip').addEventListener('click', () => camera.flip().catch(() => toast('카메라를 바꿀 수 없어요')));

// ───────── 폰 ─────────
function renderPhone() {
  for (const b of $$('#kid-row .seg-btn')) b.setAttribute('aria-checked', String((b.dataset.kid === '1') === phoneKid));
}
for (const b of $$('#kid-row .seg-btn')) b.addEventListener('click', () => { phoneKid = b.dataset.kid === '1'; store.set('phoneKid', phoneKid); renderPhone(); });
$('#btn-phone-go').addEventListener('click', openPlace);
function startPhone() {
  game.setup({ input: 'touch', zones: [{ kid: phoneKid }], place });
  startPlay();
}

// ───────── 놀기 ─────────
// 처음이면 따라 하기부터 (카메라와 폰은 따로 기억)
function startPlay(learned = false) {
  if (!learned && wantsPractice(LEARN, game.input)) {
    show('learn'); requestWake();
    startLearn(game, { host: $('#ui'), mute: () => !speech.on, onDone: () => startPlay(true) });
    return;
  }
  show('play');
  game.countdown();
  requestWake();
}

$('#btn-pause').addEventListener('click', () => { game.pause(true); show('pause'); });
$('#btn-resume').addEventListener('click', () => { game.pause(false); show('play'); });
$('#btn-finish').addEventListener('click', () => { game.pause(false); finish(game.stats()); });

function onEvent(type, data) {
  if (type === 'raise' && screen === 'lobby') { sfx.cheer(); startPlay(); }
  else if (type === 'over') finish(data);
}

function finish(st) {
  if (screen === 'result') return;
  game.state = 'idle';
  const key = `best.${game.input}`;
  const prev = store.get(key, 0);
  const isBest = st.hits > prev;
  if (isBest) store.set(key, st.hits);
  $('#r-hits').textContent = String(st.hits);
  $('#r-combo').textContent = `${st.bestCombo}번`;
  $('#r-best').textContent = `${Math.max(prev, st.hits)}번`;
  const m = Math.floor(st.seconds / 60), s = st.seconds % 60;
  $('#r-time').textContent = m ? `${m}분 ${s}초` : `${s}초`;
  const line = isBest && prev > 0 ? 'end-best' : st.hits >= 50 ? 'end-50' : st.hits >= 30 ? 'end-30' : st.hits >= 10 ? 'end-10' : 'end-0';
  $('#r-msg').textContent = LINES[line];
  show('result');
  speech.say(line, { force: true });
  if (isBest) sfx.cheer();
  releaseWake();
}

$('#btn-again').addEventListener('click', () => {
  if (game.input === 'camera') { game.setup({ input: 'camera', zones: game.zones, place }); show('lobby'); game.lobby(); setLobbyMsg(''); }
  else { game.setup({ input: 'touch', zones: game.zones, place }); startPlay(); }
});
$('#btn-home').addEventListener('click', () => toTitle());

// ───────── 설정 ─────────
function renderSettings() {
  $('#set-video').checked = game.showVideo;
  $('#set-sound').checked = sound.on;
  $('#set-voice').checked = speech.on;
}
$('#set-video').addEventListener('change', (e) => { game.showVideo = e.target.checked; store.set('video', game.showVideo); });
$('#set-sound').addEventListener('change', (e) => { sound.on = e.target.checked; localStorage.setItem('pong.sound', sound.on ? '1' : '0'); });
$('#set-voice').addEventListener('change', (e) => { speech.on = e.target.checked; localStorage.setItem('pong.voice', speech.on ? '1' : '0'); if (!speech.on) speech.stop(); });

// ───────── 전체화면·화면 꺼짐 막기 ─────────
const fsBtn = $('[data-fs]');
if (fs.isStandalone()) fsBtn.hidden = true;
fsBtn.addEventListener('click', async () => {
  if (fs.supported()) { await fs.toggle(); return; }
  const g = fs.guide();
  toast(g.steps.length ? `${g.title} ${g.steps.join(' → ')}` : g.note, 6000);
});

let wake = null;
async function requestWake() { try { wake = await navigator.wakeLock?.request('screen'); } catch { wake = null; } }
function releaseWake() { try { wake?.release(); } catch { /* noop */ } wake = null; }
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play') { game.pause(true); show('pause'); }
});

let toastTimer = 0;
function toast(t, ms = 3500) {
  const el = $('#toast');
  el.textContent = t; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, ms);
}


document.fonts?.load('900 40px Pretendard').catch(() => {});
toTitle();
loadArt();
