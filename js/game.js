// 퐁퐁! 풍선 띄우기 — 풍선 물리·손 맞추기·그리기
//  카메라: 사람마다 두 손을 찾아, 손이 풍선에 닿으면 쳐 올림
//  폰: 풍선을 톡 누르면 쳐 올림 (여러 손가락 동시에 돼요)
//  아이 자리(아기 모드)에서는 풍선이 천천히 떨어지고, 바닥에 닿아도 통! 튀어 올라요
import { sfx } from './audio.js';
import { speech } from './speech.js';
import { ART } from './sprites.js';

export const COLORS = [
  { body: '#ff4b4b', dark: '#c81e2b', name: '빨강' },
  { body: '#ffc21a', dark: '#d98a00', name: '노랑' },
  { body: '#2f9dff', dark: '#1460c8', name: '파랑' },
  { body: '#35c96b', dark: '#13904a', name: '초록' },
  { body: '#ff8a2a', dark: '#d1520d', name: '주황' },
];
export const MATS = ['#ff6b5a', '#3a9ef5', '#ffbf2e', '#43c46f'];
// 장소: 친 횟수가 늘면 배경이 바뀜 (그림이 없으면 하늘 색만 바뀜)
export const STAGES = [
  { at: 0, key: 'morning', floor: ['#5cbf4f', '#4aa840'], name: '우리 집 뒷마당', sky: ['#5ec2ff', '#a9e2ff', '#e3f6ff'], hill: ['#9be27d', '#7fd067'] },
  { at: 20, key: 'park', floor: ['#5cbf4f', '#4aa840'], name: '꽃 핀 공원', sky: ['#3fb0ff', '#9fdcff', '#f0fbff'], hill: ['#8bdc6a', '#62c255'] },
  { at: 40, key: 'beach', floor: ['#f2d38a', '#e0bd6c'], name: '바닷가', sky: ['#33a8f0', '#8fd8ff', '#fff3c8'], hill: ['#ffe3a1', '#f5cf7d'] },
  { at: 60, key: 'sunset', floor: ['#b7954f', '#9c7e3f'], name: '노을 언덕', sky: ['#ff9b6a', '#ffc58a', '#ffe9c2'], hill: ['#c9a25d', '#a98a4c'] },
  { at: 80, key: 'night', floor: ['#2f5547', '#264639'], name: '별빛 축제', sky: ['#1d3a7a', '#3c5fa8', '#7a8fd0'], hill: ['#3f6a5a', '#2f5547'] },
];
export const stageAt = (hits) => { let i = 0; STAGES.forEach((s, k) => { if (hits >= s.at) i = k; }); return i; };
const RULES = {
  lives: 3,
  every: 10,            // 열 번마다 풍선이 늘거나 커짐
  growBy: 1.16, growMax: 1.75,
  speedBy: 1.05, speedMax: 1.45,
  hitCoolMs: 380,       // 같은 손이 같은 풍선을 다시 칠 수 있기까지
  respawnMs: 1500,
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);
const ease = (k) => 1 - Math.pow(1 - k, 3);
const FONT = 'Pretendard, system-ui, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

export class Game {
  constructor(canvas, opts) {
    this.cv = canvas;
    this.cx = canvas.getContext('2d');
    this.onEvent = opts.onEvent || (() => {});
    this.camera = opts.camera || null;
    this.showVideo = true;
    this.state = 'idle';
    this.t = 0;
    this.balloons = []; this.parts = []; this.texts = []; this.rings = []; this.confetti = [];
    this.hands = new Map();
    this.clouds = Array.from({ length: 6 }, (_, i) => ({ x: Math.random(), y: rand(0.08, 0.5), s: rand(0.7, 1.4), v: rand(0.006, 0.014) * (i % 2 ? 1 : 0.7) }));
    this.shake = 0; this.flash = 0;
    this.banner = null;
    this.warn = null; this._warnAt = 0;
    this.resize();
    addEventListener('resize', () => this.resize());
    canvas.addEventListener('pointerdown', (e) => this._tap(e));
    this._last = performance.now();
    const loop = (now) => { this._frame(now); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }

  resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const r = this.cv.getBoundingClientRect();
    this.W = r.width || innerWidth; this.H = r.height || innerHeight;
    this.cv.width = Math.round(this.W * dpr); this.cv.height = Math.round(this.H * dpr);
    this.cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dpr = dpr;
    this.floorY = this.H * (this.input === 'touch' ? 0.88 : 0.9);
  }

  // ───────── 판 준비 ─────────
  // setup: { input: 'camera'|'touch', zones: [{ kid }], place: 어느 장소에서 시작할지 (배경만 다름) }
  setup({ input, zones, place = 0 }) {
    this.input = input;
    this.zones = zones.length ? zones : [{ kid: false }];
    this.allKid = this.zones.every((z) => z.kid);
    this.resize();
    const base = input === 'touch' ? Math.min(this.W, this.H) * 0.13 : this.H * 0.105;
    this.R0 = base;
    this.maxBalloons = input === 'touch' ? 3 : clamp(this.zones.length + 1, 2, 4);
    this.hits = 0; this.combo = 0; this.bestCombo = 0; this.drops = 0;
    this.lives = this.allKid ? Infinity : RULES.lives;
    this.size = 1; this.speed = 1;
    this.balloons = []; this.parts = []; this.texts = []; this.rings = []; this.confetti = [];
    this.hands.clear();
    this.banner = null; this.warn = null;
    this.colorIdx = 0;
    this.playMs = 0;
    this.place = place; this.stage = this.prevStage = place; this.stageT = 9;
    this.poofs = [];
  }

  lobby() {
    this.state = 'lobby';
    this.balloons = [this._newBalloon(this.W / 2, this.H * 0.3, { practice: true })];
    this._raiseMs = 0;
  }

  countdown() {
    this.state = 'count';
    this.countT = 0; this._lastBeep = -1;
    this.balloons = [this._newBalloon(this.W / 2, this.H * 0.28)];
    this.balloons[0].held = true;
  }

  // 첫 화면: 풍선들이 둥실둥실 올라감 (톡 누르면 통 튀어요)
  attract() {
    this.state = 'attract';
    this.setup({ input: 'touch', zones: [{ kid: true }] });
    this.state = 'attract';
    const n = this.W > this.H ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const b = this._newBalloon(this.W * (i + 0.5) / n + rand(-20, 20), this.H * rand(0.3, 1.1));
      b.r = this.R0 * rand(0.6, 0.95); b.float = rand(0.05, 0.1);
      this.balloons.push(b);
    }
  }

  pause(on) { this.paused = on; if (!on) this._last = performance.now(); }

  stop() { this.state = 'idle'; this.balloons = []; }

  // ───────── 풍선 ─────────
  _newBalloon(x, y, o = {}) {
    const ci = this.colorIdx++ % COLORS.length, c = COLORS[ci];
    const b = {
      x, y, vx: o.vx || 0, vy: o.vy || 0, r: this.R0 * this.size, c, ci,
      sq: 0, sqv: 0, tilt: 0, ph: Math.random() * 6.28, hitAt: -9, hitBy: new Map(),
      danger: false, warned: false, alive: true, born: this.t, practice: !!o.practice,
      // 20번부터는 모양 풍선(하트·별·수박…)이 섞여 나와요 (그림이 있을 때만)
      shape: !o.practice && this.hits >= 20 && ART.shapes && Math.random() < 0.5 ? pickShape() : -1,
      str: [], happy: 0,
    };
    for (let i = 0; i < 9; i++) b.str.push({ x, y: y + b.r * 1.12 + i * b.r * 0.16, px: x, py: y + b.r * 1.12 + i * b.r * 0.16 });
    return b;
  }

  zoneAt(x) { return clamp(Math.floor((x / this.W) * this.zones.length), 0, this.zones.length - 1); }
  kidAt(x) { return this.zones[this.zoneAt(x)]?.kid; }

  _hit(b, fx, fy, hvx = 0, hvy = 0, key = 'tap') {
    const now = this.t * 1000;
    if (b.popped || b.held) return false;
    const last = b.hitBy.get(key) || -1e9;
    if (now - last < RULES.hitCoolMs || now - b.hitAt * 1000 < 110) return false;
    b.hitBy.set(key, now); b.hitAt = this.t;
    const H = this.H;
    const kid = this.kidAt(b.x);
    const U = H * (kid ? 0.7 : 0.78) * Math.sqrt(this.speed);
    const up = Math.max(U, Math.min(H * 1.15, -hvy * 0.55));
    b.vy = -up;
    const off = clamp((b.x - fx) / (b.r * 1.3), -1, 1);
    b.vx = clamp(b.vx * 0.3 + off * H * 0.32 + hvx * 0.22 + rand(-1, 1) * H * 0.03, -H * 0.6, H * 0.6);
    b.sq = 0.28; b.sqv = 0; b.happy = 0.45; b.danger = false; b.warned = false;
    b.tilt = clamp(-off * 0.5, -0.5, 0.5);
    this.rings.push({ x: fx, y: fy, t: 0, c: b.c.body });
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + rand(-1.3, 1.3);
      const s = rand(0.25, 0.6) * H;
      this.parts.push({ x: fx, y: fy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.7), t: 0, kind: 'star', c: i % 3 ? '#fff6b0' : b.c.body, s: rand(0.6, 1.2) });
    }
    if (b.practice) { sfx.pong(this.combo++ % 8, this.size); return true; }
    if (this.state !== 'play') return true;
    this.hits++; this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    sfx.pong(this.hits - 1, this.size);
    this.countPop = 1;
    const words = ['퐁!', '퐁!', '통!', '좋아!', '퐁!', '높이!'];
    this.texts.push({ x: b.x + rand(-20, 20), y: Math.max(this.H * 0.2, b.y - b.r * 1.3), t: 0, s: words[this.hits % words.length], c: b.c.dark, size: 0.05 });
    this.onEvent('hit', { hits: this.hits });
    if (this.hits % RULES.every === 0) this._milestone(b);
    return true;
  }

  _milestone(from) {
    const n = this.hits;
    let msg, say;
    const canAdd = this.balloons.filter((b) => !b.popped).length < this.maxBalloons;
    const canGrow = this.size * RULES.growBy <= RULES.growMax;
    // 10·30·50번은 풍선 하나 더, 20·40번은 커지기. 못 하면 다른 쪽, 둘 다 못 하면 빨라지기
    const wantAdd = (n / RULES.every) % 2 === 1;
    if ((wantAdd && canAdd) || (!canGrow && canAdd)) {
      const nb = this._newBalloon(from.x, from.y, { vx: -from.vx || this.H * 0.25, vy: from.vy * 0.9 });
      nb.r = from.r; nb.sq = 0.3;
      this.balloons.push(nb);
      msg = '풍선이 하나 더!'; say = `${n}번! 풍선이 하나 더!`;
      sfx.level();
    } else if (canGrow) {
      this.size *= RULES.growBy;
      msg = '풍선이 커져요!'; say = `${n}번! 풍선이 커져요!`;
      sfx.grow();
    } else {
      this.speed = Math.min(RULES.speedMax, this.speed * RULES.speedBy);
      msg = '조금 빨라져요!'; say = `${n}번! 조금 빨라져요!`;
      sfx.level();
    }
    if (canGrow || canAdd) this.speed = Math.min(RULES.speedMax, this.speed * 1.02);
    const st = (stageAt(n) + this.place) % STAGES.length;
    if (st !== this.stage) { this.prevStage = this.stage; this.stage = st; this.stageT = 0; msg += ` ${STAGES[st].name}에 왔어요!`; say += ` ${STAGES[st].name}에 왔어요!`; }
    this.banner = { big: `${n}번!`, small: msg, t: 0 };
    this.flash = 0.35;
    for (let i = 0; i < 70; i++) this.confetti.push(this._confetto());
    speech.say(say, { force: true });
    this.onEvent('milestone', { hits: n, msg });
  }

  _confetto() {
    const cols = ['#ff4b4b', '#ffc21a', '#2f9dff', '#35c96b', '#ffffff', '#ff8a2a'];
    return { x: rand(0, this.W), y: rand(-this.H * 0.3, -10), vx: rand(-40, 40), vy: rand(this.H * 0.15, this.H * 0.35), r: rand(0, 6.28), vr: rand(-8, 8), w: rand(6, 12), c: cols[(Math.random() * cols.length) | 0], t: 0 };
  }

  _drop(b) {
    b.popped = true; b.popAt = this.t;
    this.drops++; this.combo = 0;
    if (Number.isFinite(this.lives)) this.lives--;
    this.shake = 0.35;
    sfx.pop();
    for (let i = 0; i < 16; i++) {
      const a = rand(0, 6.28), s = rand(0.2, 0.55) * this.H;
      this.parts.push({ x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - this.H * 0.2, life: rand(0.5, 0.9), t: 0, kind: 'shard', c: b.c.body, s: rand(0.6, 1.3), r: rand(0, 6) });
    }
    this.texts.push({ x: b.x, y: this.floorY - b.r * 1.6, t: 0, s: '펑!', c: '#333', size: 0.08 });
    (this.poofs ||= []).push({ x: b.x, y: b.y, r: b.r, t: 0 });
    this.onEvent('drop', { lives: this.lives });
    if (this.lives <= 0) {
      this.state = 'over'; this.overT = 0;
      speech.say('아이고, 다 떨어졌어요!', { force: true });
      sfx.end();
      setTimeout(() => this.onEvent('over', this.stats()), 1600);
      return;
    }
    speech.say(this.lives === 1 ? '이제 하나 남았어요!' : '괜찮아, 다시!', { force: true });
    setTimeout(() => {
      if (this.state !== 'play') return;
      const i = this.balloons.indexOf(b);
      const nb = this._newBalloon(rand(this.W * 0.25, this.W * 0.75), -this.R0 * this.size * 1.5, { vy: this.H * 0.05 });
      nb.sq = 0.2;
      if (i >= 0) this.balloons[i] = nb; else this.balloons.push(nb);
    }, RULES.respawnMs);
  }

  stats() {
    return { hits: this.hits, bestCombo: this.bestCombo, balloons: this.balloons.length, seconds: Math.round(this.playMs / 1000), drops: this.drops };
  }

  // ───────── 입력: 폰 톡 ─────────
  _tap(e) {
    if (this.paused) return;
    if (!['play', 'lobby', 'attract'].includes(this.state)) return;
    const r = this.cv.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = Infinity;
    for (const b of this.balloons) {
      if (b.popped) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < b.r * 1.5 && d < bd) { best = b; bd = d; }
    }
    if (best) this._hit(best, x, Math.max(y, best.y + best.r * 0.3), 0, 0, `p${e.pointerId}`);
  }

  // ───────── 입력: 카메라 손 ─────────
  _videoRect() {
    const A = this.camera?.aspect || 16 / 9;
    let vw = this.W, vh = this.W / A;
    if (vh < this.H) { vh = this.H; vw = this.H * A; }
    return { x: (this.W - vw) / 2, y: (this.H - vh) / 2, w: vw, h: vh };
  }

  _updateHands(dt) {
    const cam = this.camera;
    if (!cam || this.input !== 'camera') return;
    const vr = this._videoRect();
    const mir = cam.mirror;
    const P = (lm, i) => ({ x: vr.x + (mir ? 1 - lm[i * 3] : lm[i * 3]) * vr.w, y: vr.y + lm[i * 3 + 1] * vr.h, v: lm[i * 3 + 2] });
    const fresh = performance.now() - cam.peopleAt < 600;
    const people = fresh ? cam.people : [];
    const bodies = [];
    for (const lm of people) {
      const ls = P(lm, 11), rs = P(lm, 12);
      if (ls.v < 0.35 || rs.v < 0.35) continue;
      const sw = Math.max(12, Math.hypot(ls.x - rs.x, ls.y - rs.y));
      bodies.push({ lm, cx: (ls.x + rs.x) / 2, cy: (ls.y + rs.y) / 2, sw, nose: P(lm, 0) });
    }
    bodies.sort((a, b) => a.cx - b.cx);
    this.bodies = bodies;
    const seen = new Set();
    bodies.forEach((bd, pi) => {
      for (const [side, w, el, ix, pk] of [['L', 15, 13, 19, 17], ['R', 16, 14, 20, 18]]) {
        const W = P(bd.lm, w), E = P(bd.lm, el), I = P(bd.lm, ix), K = P(bd.lm, pk);
        if (W.v < 0.4) continue;
        // 손바닥 가운데 = 손목·검지·새끼 평균에서 팔 방향으로 조금 더
        let px = (W.x + I.x + K.x) / 3, py = (W.y + I.y + K.y) / 3;
        if (E.v > 0.3) { px += (px - E.x) * 0.25; py += (py - E.y) * 0.25; }
        const key = `${pi}${side}`;
        seen.add(key);
        const hr = clamp(bd.sw * 0.42, this.H * 0.04, this.H * 0.1);
        let h = this.hands.get(key);
        if (!h) { h = { x: px, y: py, tx: px, ty: py, px, py, vx: 0, vy: 0, r: hr, zone: 0, a: 0 }; this.hands.set(key, h); }
        h.tx = px; h.ty = py; h.r = hr; h.zone = this.zoneAt(bd.cx); h.seen = this.t;
      }
    });
    for (const [k, h] of this.hands) {
      if (!seen.has(k) && this.t - (h.seen || 0) > 0.4) { this.hands.delete(k); continue; }
      h.px = h.x; h.py = h.y;
      const k2 = 1 - Math.exp(-dt * 22);
      h.x += (h.tx - h.x) * k2; h.y += (h.ty - h.y) * k2;
      const ivx = (h.x - h.px) / Math.max(dt, 1e-3), ivy = (h.y - h.py) / Math.max(dt, 1e-3);
      h.vx = h.vx * 0.6 + ivx * 0.4; h.vy = h.vy * 0.6 + ivy * 0.4;
      h.a = Math.min(1, h.a + dt * 5);
      // 손이 지나간 길(앞 위치→지금 위치)이 풍선에 닿았는지
      for (const b of this.balloons) {
        if (b.popped) continue;
        const d = segDist(b.x, b.y, h.px, h.py, h.x, h.y);
        if (d < b.r + h.r * 0.75) {
          const fy = Math.max(h.y, b.y + b.r * 0.2);
          if (this._hit(b, h.x, fy, h.vx, h.vy, k)) h.hitAt = this.t;
        }
      }
    }
    // 옆 사람과 너무 가까우면 알려 주기 (팔 뻗다 부딪히지 않게)
    if (this.state === 'play' || this.state === 'lobby') {
      for (let i = 1; i < bodies.length; i++) {
        const a = bodies[i - 1], b = bodies[i];
        if (b.cx - a.cx < Math.max(a.sw, b.sw) * 1.9) {
          if (this.t - this._warnAt > 5) {
            this._warnAt = this.t;
            this.warn = { t: 0, x: (a.cx + b.cx) / 2 };
            speech.say('옆 사람과 한 걸음 떨어져요');
          }
        }
      }
    }
  }

  // ───────── 한 프레임 ─────────
  _frame(now) {
    let dt = Math.min(0.05, (now - this._last) / 1000);
    this._last = now;
    if (this.paused) dt = 0;
    this.t += dt;
    if (this.state === 'over') { this.overT += dt; dt *= 0.35; }
    if (this.state === 'play') this.playMs += dt * 1000;
    this._update(dt);
    this._draw();
  }

  _update(dt) {
    if (dt <= 0) return;
    const H = this.H, W = this.W;
    for (const c of this.clouds) { c.x += c.v * dt; if (c.x > 1.2) c.x = -0.2; }
    this._updateHands(dt);

    if (this.state === 'count') {
      this.countT += dt;
      const n = Math.floor(this.countT);
      if (n !== this._lastBeep && n <= 3) { this._lastBeep = n; sfx.beep(n === 3); if (n < 3) speech.say(['셋', '둘', '하나'][n], { force: true, rate: 1.2 }); else speech.say('퐁!', { force: true }); }
      if (this.countT >= 3.3) {
        this.state = 'play';
        const b = this.balloons[0]; b.held = false; b.vy = -H * 0.35; b.vx = rand(-1, 1) * H * 0.1;
        this.onEvent('start');
      }
    }

    // 손 두 개 번쩍 → 시작 (카메라 준비 화면)
    if (this.state === 'lobby' && this.bodies) {
      const up = this.bodies.some((bd) => {
        const l = bd.lm[15 * 3 + 1], r = bd.lm[16 * 3 + 1], n = bd.lm[1];
        return bd.lm[15 * 3 + 2] > 0.5 && bd.lm[16 * 3 + 2] > 0.5 && l < n && r < n;
      });
      this._raiseMs = up ? this._raiseMs + dt * 1000 : Math.max(0, this._raiseMs - dt * 2000);
      this.raiseK = Math.min(1, this._raiseMs / 900);
      if (this._raiseMs > 900) { this._raiseMs = 0; this.onEvent('raise'); }
    }

    const live = this.balloons.filter((b) => !b.popped);
    for (const b of this.balloons) {
      if (b.popped) continue;
      const kid = b.practice || this.kidAt(b.x);
      const sp = b.practice ? 0.8 : this.speed;
      if (this.state !== 'attract') b.r += (this.R0 * this.size - b.r) * Math.min(1, dt * 4);
      if (this.state === 'attract') {
        b.vy += (-this.H * b.float - b.vy) * Math.min(1, dt * 1.5);
        b.vx += Math.sin(this.t * 0.9 + b.ph) * H * 0.03 * dt; b.vx *= Math.exp(-dt);
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y < -b.r * 3) { b.y = H + b.r * 1.5; b.x = rand(b.r, W - b.r); b.vx = 0; }
        b.r += 0; // 크기 그대로
      } else if (b.held) {
        b.y += (H * 0.28 + Math.sin(this.t * 2.4) * H * 0.02 - b.y) * Math.min(1, dt * 5);
        b.x += (W / 2 - b.x) * Math.min(1, dt * 3);
      } else {
        const g = H * 0.5 * sp;
        const vt = H * (kid ? 0.15 : 0.3) * sp;
        b.vy += g * dt;
        if (b.vy > vt) b.vy = vt + (b.vy - vt) * Math.exp(-dt * 7);
        if (b.vy < 0) b.vy *= Math.exp(-dt * 0.5);
        b.vx += Math.sin(this.t * 1.3 + b.ph) * H * 0.05 * dt;
        b.vx *= Math.exp(-dt * 0.9);
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      // 벽·천장
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.7; }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.7; }
      if (this.state === 'attract') { if (b.x < b.r || b.x > W - b.r) b.vx *= -1; }
      else if (b.y < b.r * 1.05 && b.vy < 0) { b.y = b.r * 1.05; b.vy = Math.abs(b.vy) * 0.35; }
      // 바닥
      const fl = this.state === 'attract' ? Infinity : this.floorY - b.r * 1.12;
      b.danger = !b.held && b.vy > 0 && b.y > fl - H * 0.2 && !kid;
      if (b.danger && !b.warned && (this.state === 'play')) {
        b.warned = true; sfx.warn();
        speech.say('떨어진다!');
      }
      if (b.y >= fl) {
        if (kid || this.state !== 'play') {
          b.y = fl; b.vy = -H * (b.practice ? 0.75 : 0.85); b.vx += rand(-1, 1) * H * 0.08;
          b.sq = -0.3; b.sqv = 0; b.warned = false;
          if (this.state === 'play' || b.practice) sfx.boing();
          for (let i = 0; i < 8; i++) this.parts.push({ x: b.x + rand(-b.r, b.r) * 0.6, y: this.floorY, vx: rand(-1, 1) * H * 0.2, vy: -rand(0.05, 0.2) * H, life: 0.5, t: 0, kind: 'dust', c: '#ffffff', s: rand(0.6, 1.2) });
          if (this.state === 'play') this.texts.push({ x: b.x, y: this.floorY - b.r * 2.2, t: 0, s: '통!', c: '#2c7a3f', size: 0.06 });
          this.combo = 0;
        } else this._drop(b);
      }
      // 찌그러짐 스프링 (톡 맞으면 납작했다 통)
      b.sqv += (-b.sq * 260 - b.sqv * 11) * dt;
      b.sq += b.sqv * dt;
      b.tilt += (clamp(b.vx / H, -0.6, 0.6) * 0.5 - b.tilt) * Math.min(1, dt * 4);
      b.happy = Math.max(0, b.happy - dt);
      // 줄 (늘어진 끈)
      const knotX = b.x - Math.sin(b.tilt) * b.r * 1.12, knotY = b.y + Math.cos(b.tilt) * b.r * 1.12;
      const seg = b.r * 0.17;
      b.str[0].x = knotX; b.str[0].y = knotY;
      for (let i = 1; i < b.str.length; i++) {
        const p = b.str[i];
        const vx = (p.x - p.px) * 0.94, vy = (p.y - p.py) * 0.94;
        p.px = p.x; p.py = p.y;
        p.x += vx; p.y += vy + H * 0.25 * dt * dt * 60;
      }
      for (let k = 0; k < 3; k++) {
        for (let i = 1; i < b.str.length; i++) {
          const a = b.str[i - 1], p = b.str[i];
          const dx = p.x - a.x, dy = p.y - a.y, d = Math.hypot(dx, dy) || 1;
          const f = (d - seg) / d;
          if (i === 1) { p.x -= dx * f; p.y -= dy * f; } else { a.x += dx * f * 0.5; a.y += dy * f * 0.5; p.x -= dx * f * 0.5; p.y -= dy * f * 0.5; }
        }
        b.str[0].x = knotX; b.str[0].y = knotY;
      }
    }
    // 풍선끼리 부딪히면 살짝 밀어냄
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.r + b.r;
      if (d < m) {
        const nx = dx / d, ny = dy / d, o = (m - d) / 2;
        a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv < 0) { const j2 = -rv * 0.9; a.vx -= nx * j2 / 2; a.vy -= ny * j2 / 2; b.vx += nx * j2 / 2; b.vy += ny * j2 / 2; }
      }
    }
    // 효과들
    for (const p of this.parts) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += H * (p.kind === 'star' ? 0.9 : 1.3) * dt; p.vx *= Math.exp(-dt * 2);
      if (p.r != null) p.r += dt * 8;
    }
    this.parts = this.parts.filter((p) => p.t < p.life);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < 0.45);
    for (const s of this.texts) s.t += dt;
    this.texts = this.texts.filter((s) => s.t < 0.9);
    for (const c of this.confetti) { c.t += dt; c.x += (c.vx + Math.sin(c.t * 3 + c.r) * 30) * dt; c.y += c.vy * dt; c.r += c.vr * dt; }
    this.confetti = this.confetti.filter((c) => c.y < H + 20 && c.t < 6);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > 2.2) this.banner = null; }
    if (this.warn) { this.warn.t += dt; if (this.warn.t > 2.5) this.warn = null; }
    this.shake = Math.max(0, this.shake - dt);
    this.stageT = (this.stageT || 0) + dt;
    if (this.poofs) { for (const f of this.poofs) f.t += dt; this.poofs = this.poofs.filter((f) => f.t < 0.5); }
    this.flash = Math.max(0, this.flash - dt);
    this.countPop = Math.max(0, (this.countPop || 0) - dt * 3);
  }

  // ───────── 그리기 ─────────
  _draw() {
    const g = this.cx, W = this.W, H = this.H;
    g.save();
    if (this.shake > 0) g.translate(rand(-1, 1) * this.shake * 14, rand(-1, 1) * this.shake * 10);
    this._drawBack(g);
    this._drawFloor(g);
    for (const r of this.rings) {
      const k = r.t / 0.45;
      g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; g.lineWidth = 6 * (1 - k) + 1;
      g.beginPath(); g.arc(r.x, r.y, 20 + k * H * 0.12, 0, 6.283); g.stroke();
    }
    for (const b of this.balloons) if (!b.popped) this._drawBalloon(g, b);
    if (this.poofs && ART.fx?.[2]) for (const f of this.poofs) {
      const k = f.t / 0.5, z = f.r * (2 + k * 1.5), im = ART.fx[2];
      g.globalAlpha = 1 - k; g.drawImage(im.cv, f.x - z / 2, f.y - z / 2, z, z * im.h / im.w); g.globalAlpha = 1;
    }
    this._drawParts(g);
    this._drawHands(g);
    for (const s of this.texts) {
      const k = s.t / 0.9;
      const sc = k < 0.15 ? ease(k / 0.15) * 1.15 : 1.15 - (k - 0.15) * 0.2;
      g.save(); g.globalAlpha = 1 - Math.max(0, (k - 0.6) / 0.4);
      g.translate(s.x, s.y - k * H * 0.06); g.scale(sc, sc);
      this._text(g, s.s, 0, 0, H * s.size, s.c, '#fff', 0.22);
      g.restore();
    }
    for (const c of this.confetti) {
      g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillStyle = c.c;
      g.fillRect(-c.w / 2, -c.w / 4 * Math.abs(Math.cos(c.t * 6)), c.w, c.w / 2 * Math.abs(Math.cos(c.t * 6)) + 1);
      g.restore();
    }
    g.restore();
    this._drawHud(g);
    if (this.flash > 0) { g.fillStyle = `rgba(255,255,255,${this.flash * 1.2})`; g.fillRect(0, 0, W, H); }
  }

  _drawBack(g) {
    const W = this.W, H = this.H;
    const cam = this.camera;
    const video = this.input === 'camera' && cam?.ready && !cam.fake && this.showVideo && cam.video.videoWidth;
    // 장소가 바뀌면 1초 동안 스르르 바뀜
    const cur = this.stage || 0, prev = this.prevStage || 0, fade = Math.min(1, (this.stageT ?? 9) / 1.2);
    if (fade < 1 && prev !== cur) { this._drawPlace(g, prev); g.save(); g.globalAlpha = fade; this._drawPlace(g, cur); g.restore(); }
    else this._drawPlace(g, cur);
    if (video) {
      // 내 모습: 카메라 화면을 거울처럼, 하늘빛을 살짝 덮어 풍선이 잘 보이게
      const vr = this._videoRect();
      g.save();
      g.globalAlpha = 0.82;
      if (cam.mirror) { g.translate(W, 0); g.scale(-1, 1); g.drawImage(cam.video, W - vr.x - vr.w, vr.y, vr.w, vr.h); }
      else g.drawImage(cam.video, vr.x, vr.y, vr.w, vr.h);
      g.restore();
      g.fillStyle = 'rgba(150,215,255,0.22)'; g.fillRect(0, 0, W, H);
    }
  }

  _drawPlace(g, i) {
    const W = this.W, H = this.H, st = STAGES[i];
    const im = ART.bg[st.key] || (this.state === 'attract' || this.state === 'idle' ? ART.bg.morning : null);
    if (im) {
      // 그림 배경 (화면을 꽉 채우게 잘라서), 그 위로 구름 두어 개만 흘러감
      const k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
      g.drawImage(im, (W - dw) / 2, H - dh, dw, dh);
      if (st.key !== 'night') for (const c of this.clouds.slice(0, 2)) this._cloud(g, c.x * W, c.y * H * 0.6, Math.min(W, H) * 0.045 * c.s);
    } else this._drawSky(g, st);
  }

  _drawSky(g, st = STAGES[0]) {
    const W = this.W, H = this.H;
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, st.sky[0]); sky.addColorStop(0.6, st.sky[1]); sky.addColorStop(1, st.sky[2]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // 해 + 천천히 도는 햇살
    const sx = W * 0.86, sy = H * 0.14, sr = Math.min(W, H) * 0.07;
    const night = st.key === 'night';
    if (!night) {
      g.save(); g.translate(sx, sy); g.rotate(this.t * 0.12);
      g.fillStyle = 'rgba(255,240,170,0.35)';
      for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(sr * 1.2, -sr * 0.18); g.lineTo(sr * 2.6, 0); g.lineTo(sr * 1.2, sr * 0.18); g.fill(); }
      g.restore();
    }
    g.fillStyle = night ? '#fff6d0' : st.key === 'sunset' ? '#ff7a45' : '#ffe066'; g.beginPath(); g.arc(sx, sy, sr, 0, 6.283); g.fill();
    g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(sx - sr * 0.25, sy - sr * 0.25, sr * 0.45, 0, 6.283); g.fill();
    // 구름
    if (!night) for (const c of this.clouds) this._cloud(g, c.x * W, c.y * H, Math.min(W, H) * 0.06 * c.s);
    // 언덕
    if (st.key === 'night') {
      g.fillStyle = '#fff8d0';
      for (let i = 0; i < 40; i++) { const x = ((i * 137) % 100) / 100 * W, y = ((i * 71) % 60) / 100 * H; g.globalAlpha = 0.5 + 0.5 * Math.sin(this.t * 2 + i); g.beginPath(); g.arc(x, y, 1.5 + (i % 3), 0, 6.283); g.fill(); }
      g.globalAlpha = 1;
    }
    g.fillStyle = st.hill[0];
    g.beginPath(); g.moveTo(0, H * 0.8);
    for (let x = 0; x <= W; x += W / 24) g.lineTo(x, H * 0.76 + Math.sin(x / W * 5 + 1) * H * 0.04);
    g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = st.hill[1];
    g.beginPath(); g.moveTo(0, H * 0.86);
    for (let x = 0; x <= W; x += W / 24) g.lineTo(x, H * 0.84 + Math.sin(x / W * 7 + 3) * H * 0.03);
    g.lineTo(W, H); g.lineTo(0, H); g.fill();
  }

  _cloud(g, x, y, s) {
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.beginPath();
    g.arc(x, y, s, 0, 6.283); g.arc(x + s * 1.1, y + s * 0.2, s * 0.8, 0, 6.283);
    g.arc(x - s * 1.1, y + s * 0.25, s * 0.7, 0, 6.283); g.arc(x + s * 0.3, y - s * 0.5, s * 0.75, 0, 6.283);
    g.fill();
  }

  _drawFloor(g) {
    const W = this.W, H = this.H, fy = this.floorY;
    const n = this.zones?.length || 1;
    if (this.input === 'camera') {
      // 자리 표시: 사람 수만큼 바닥 매트 (여기 서서 하면 부딪히지 않아요)
      const occ = new Set((this.bodies || []).map((b) => this.zoneAt(b.cx)));
      for (let i = 0; i < n; i++) {
        const x0 = (W / n) * i, w = W / n;
        const on = occ.has(i);
        g.fillStyle = MATS[i % 4];
        g.globalAlpha = on ? 0.95 : 0.6;
        roundRect(g, x0 + w * 0.06, fy + 4, w * 0.88, H - fy + 30, 18); g.fill();
        g.globalAlpha = 1;
        g.fillStyle = 'rgba(255,255,255,0.35)';
        roundRect(g, x0 + w * 0.1, fy + 10, w * 0.8, (H - fy) * 0.28, 10); g.fill();
        const kid = this.zones[i]?.kid;
        const label = n === 1 ? (kid ? '아기 자리' : '여기 서요') : `${i + 1}번 ${kid ? '아기' : ''}자리`;
        this._text(g, label, x0 + w / 2, fy + (H - fy) * 0.58, Math.min(H * 0.04, w * 0.12), '#fff', 'rgba(0,0,0,0.25)', 0.12);
        if (i > 0) {
          g.strokeStyle = 'rgba(255,255,255,0.55)'; g.setLineDash([10, 12]); g.lineWidth = 3;
          g.beginPath(); g.moveTo(x0, fy - H * 0.08); g.lineTo(x0, H); g.stroke(); g.setLineDash([]);
        }
      }
    } else {
      // 폰: 잔디 바닥
      const fc = STAGES[this.stage || 0].floor;
      g.fillStyle = fc[0]; g.fillRect(0, fy, W, H - fy);
      g.fillStyle = fc[1];
      for (let x = 0; x < W; x += 14) { g.beginPath(); g.moveTo(x, fy + 2); g.lineTo(x + 5, fy - 9 - ((x * 7) % 6)); g.lineTo(x + 10, fy + 2); g.fill(); }
      if (this.allKid && this.state !== 'attract') this._text(g, '아기 모드: 떨어져도 통!', W / 2, fy + (H - fy) * 0.5, Math.min(H * 0.03, W * 0.05), '#fff', 'rgba(0,0,0,0.2)', 0.12);
    }
  }

  _drawBalloon(g, b) {
    const r = b.r;
    // 줄
    g.strokeStyle = 'rgba(70,70,70,0.75)'; g.lineWidth = Math.max(1.5, r * 0.035);
    g.beginPath(); g.moveTo(b.str[0].x, b.str[0].y);
    for (let i = 1; i < b.str.length - 1; i++) {
      const p = b.str[i], q = b.str[i + 1];
      g.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
    }
    g.stroke();
    // 그림자 (바닥에 가까울수록 진하게)
    const near = clamp(1 - (this.floorY - b.y) / (this.H * 0.8), 0, 1);
    if (this.state !== 'attract') {
      g.fillStyle = `rgba(0,0,0,${0.08 + near * 0.18})`;
      g.beginPath(); g.ellipse(b.x, this.floorY + 6, r * (0.5 + near * 0.5), r * 0.12, 0, 0, 6.283); g.fill();
    }
    // 위험 표시: 바닥 가까이 오면 빨간 고리가 깜빡
    if (b.danger) {
      const pul = 0.5 + 0.5 * Math.sin(this.t * 20);
      g.strokeStyle = `rgba(255,60,60,${0.5 + pul * 0.5})`; g.lineWidth = r * 0.1;
      g.beginPath(); g.arc(b.x, b.y, r * (1.3 + pul * 0.08), 0, 6.283); g.stroke();
    }
    g.save();
    g.translate(b.x, b.y); g.rotate(b.tilt);
    const sx = 1 + b.sq * 0.6, sy = 1 - b.sq * 0.6;
    g.scale(sx, sy);
    const shp = b.shape >= 0 ? ART.shapes?.[b.shape] : null;
    const fr = shp || ART.balloons?.[b.ci];
    if (shp) {
      // 모양 풍선: 얼굴 없이 그림 그대로 (매듭까지 그림에 있음)
      const w = r * 2.2, h = shp.h * (w / shp.w);
      g.drawImage(shp.cv, -w / 2, -r * 1.12, w, h);
      g.restore();
      return;
    }
    if (fr) {
      // Codex 그림 풍선: 몸통 폭 = 지름, 위쪽을 몸통 꼭대기에 맞춤 (매듭까지 그림에 있음)
      const w = r * 2.08, h = fr.h * (w / fr.w);
      g.drawImage(fr.cv, -w / 2, -r * 1.1, w, h);
    } else {
      // 매듭
      g.fillStyle = b.c.dark;
      g.beginPath(); g.moveTo(0, r * 1.02); g.lineTo(-r * 0.12, r * 1.2); g.lineTo(r * 0.12, r * 1.2); g.closePath(); g.fill();
      // 몸통 (위가 조금 더 둥근 달걀 모양)
      const grd = g.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.25);
      grd.addColorStop(0, lighten(b.c.body, 0.35)); grd.addColorStop(0.45, b.c.body); grd.addColorStop(1, b.c.dark);
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(0, r * 1.04);
      g.bezierCurveTo(r * 0.75, r * 0.95, r * 1.05, r * 0.35, r * 1.0, -r * 0.15);
      g.bezierCurveTo(r * 0.95, -r * 0.8, r * 0.5, -r * 1.08, 0, -r * 1.08);
      g.bezierCurveTo(-r * 0.5, -r * 1.08, -r * 0.95, -r * 0.8, -r * 1.0, -r * 0.15);
      g.bezierCurveTo(-r * 1.05, r * 0.35, -r * 0.75, r * 0.95, 0, r * 1.04);
      g.fill();
      // 반짝
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.beginPath(); g.ellipse(-r * 0.42, -r * 0.5, r * 0.16, r * 0.3, -0.6, 0, 6.283); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath(); g.arc(-r * 0.2, -r * 0.82, r * 0.07, 0, 6.283); g.fill();
    }
    // 얼굴: 맞으면 ^^ 웃고, 떨어질 땐 깜짝
    g.fillStyle = 'rgba(40,25,30,0.85)'; g.strokeStyle = 'rgba(40,25,30,0.85)';
    g.lineWidth = r * 0.07; g.lineCap = 'round';
    const ey = -r * 0.05, ex = r * 0.3;
    if (b.happy > 0) {
      for (const s of [-1, 1]) { g.beginPath(); g.arc(s * ex, ey + r * 0.04, r * 0.1, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      g.beginPath(); g.arc(0, r * 0.22, r * 0.17, 0.15, Math.PI - 0.15); g.stroke();
    } else if (b.danger) {
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * ex, ey, r * 0.08, r * 0.11, 0, 0, 6.283); g.fill(); }
      g.beginPath(); g.ellipse(0, r * 0.3, r * 0.1, r * 0.13, 0, 0, 6.283); g.fill();
    } else {
      const blink = (Math.sin(this.t * 1.7 + b.ph * 3) > 0.985) ? 0.2 : 1;
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * ex, ey, r * 0.07, r * 0.09 * blink, 0, 0, 6.283); g.fill(); }
      g.beginPath(); g.arc(0, r * 0.18, r * 0.13, 0.25, Math.PI - 0.25); g.stroke();
    }
    g.fillStyle = 'rgba(255,120,120,0.35)';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.52, r * 0.15, r * 0.12, r * 0.07, 0, 0, 6.283); g.fill(); }
    g.restore();
  }

  _drawParts(g) {
    for (const p of this.parts) {
      const k = p.t / p.life;
      g.globalAlpha = 1 - k;
      g.fillStyle = p.c;
      if (p.kind === 'star' && ART.fx?.[1]) { const z = this.H * 0.04 * p.s * (1 - k * 0.5), f = ART.fx[1]; g.drawImage(f.cv, p.x - z / 2, p.y - z / 2, z, z * f.h / f.w); }
      else if (p.kind === 'shard' && ART.fx?.[0]) { const z = this.H * 0.035 * p.s, f = ART.fx[0]; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.drawImage(f.cv, -z / 2, -z / 2, z, z * f.h / f.w); g.restore(); }
      else if (p.kind === 'star') star(g, p.x, p.y, this.H * 0.016 * p.s * (1 - k * 0.5));
      else if (p.kind === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillRect(-this.H * 0.012 * p.s, -this.H * 0.006 * p.s, this.H * 0.024 * p.s, this.H * 0.012 * p.s); g.restore(); }
      else { g.beginPath(); g.arc(p.x, p.y, this.H * 0.01 * p.s * (1 + k), 0, 6.283); g.fill(); }
    }
    g.globalAlpha = 1;
  }

  _drawHands(g) {
    if (this.input !== 'camera') return;
    for (const h of this.hands.values()) {
      const c = MATS[h.zone % 4];
      const pop = h.hitAt && this.t - h.hitAt < 0.25 ? 1 + (0.25 - (this.t - h.hitAt)) * 1.6 : 1;
      g.globalAlpha = h.a;
      const gl = ART.gloves?.[h.zone % 4];
      if (gl) {
        const z = h.r * 1.5 * pop;
        g.drawImage(gl.cv, h.x - z / 2, h.y - z / 2, z, z * gl.h / gl.w);
        g.globalAlpha = 1;
        continue;
      }
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.beginPath(); g.arc(h.x, h.y, h.r * 0.62 * pop, 0, 6.283); g.fill();
      g.strokeStyle = c; g.lineWidth = h.r * 0.2;
      g.beginPath(); g.arc(h.x, h.y, h.r * 0.62 * pop, 0, 6.283); g.stroke();
      g.fillStyle = c;
      g.beginPath(); g.arc(h.x, h.y, h.r * 0.28, 0, 6.283); g.fill();
      g.globalAlpha = 1;
    }
  }

  _drawHud(g) {
    const W = this.W, H = this.H;
    const u = Math.min(W, H * 1.6);
    if (this.state === 'play' || this.state === 'over' || this.state === 'count') {
      // 다 같이 친 횟수
      const s = 1 + (this.countPop || 0) * 0.25;
      g.save(); g.translate(W / 2, H * 0.09); g.scale(s, s);
      this._text(g, String(this.hits), 0, 0, u * 0.075, '#ffffff', '#1d4f86', 0.1);
      g.restore();
      // 다음 열 번까지 점 10개
      const k = this.hits % RULES.every, dw = u * 0.022;
      for (let i = 0; i < RULES.every; i++) {
        g.fillStyle = i < k ? '#ffd23f' : 'rgba(255,255,255,0.6)';
        g.strokeStyle = '#1d4f86'; g.lineWidth = 2;
        g.beginPath(); g.arc(W / 2 + (i - 4.5) * dw * 1.35, H * 0.09 + u * 0.06, dw * 0.45, 0, 6.283); g.fill(); g.stroke();
      }
      // 목숨 (하트)
      if (Number.isFinite(this.lives)) {
        for (let i = 0; i < RULES.lives; i++) {
          const f = ART.fx?.[i < this.lives ? 3 : 4], x = u * 0.045 + i * u * 0.055, y = H * 0.075;
          if (f) { const z = u * 0.05; g.drawImage(f.cv, x - z / 2, y - z / 2, z, z * f.h / f.w); }
          else heart(g, x, y, u * 0.022, i < this.lives ? '#ff4b5c' : 'rgba(255,255,255,0.55)');
        }
      } else this._text(g, '떨어져도 통!', u * 0.11, H * 0.075, u * 0.022, '#fff', '#2c7a3f', 0.18);
    }
    if (this.state === 'count') {
      const n = Math.floor(this.countT), f = this.countT - n;
      const label = n < 3 ? String(3 - n) : '퐁!';
      const sc = 1.4 - ease(Math.min(1, f * 3)) * 0.4;
      g.save(); g.globalAlpha = n >= 3 ? 1 - f * 3 : 1; g.translate(W / 2, H * 0.55); g.scale(sc, sc);
      this._text(g, label, 0, 0, u * 0.16, '#ffd23f', '#1d4f86', 0.12);
      g.restore();
    }
    if (this.banner) {
      const k = this.banner.t;
      const inK = ease(Math.min(1, k / 0.35)), out = k > 1.8 ? (k - 1.8) / 0.4 : 0;
      g.save(); g.globalAlpha = 1 - out;
      g.translate(W / 2, H * 0.4); g.scale(0.6 + inK * 0.4, 0.6 + inK * 0.4); g.rotate(Math.sin(k * 6) * 0.03 * (1 - inK * 0.7));
      this._text(g, this.banner.big, 0, -u * 0.05, u * 0.12, '#ffd23f', '#c23a1a', 0.12);
      this._text(g, this.banner.small, 0, u * 0.055, u * 0.05, '#ffffff', '#1d4f86', 0.16);
      g.restore();
    }
    if (this.warn) {
      const a = Math.min(1, this.warn.t * 4) * (this.warn.t > 2 ? 1 - (this.warn.t - 2) * 2 : 1);
      g.save(); g.globalAlpha = a;
      const bw = u * 0.5, bh = u * 0.06, x = clamp(this.warn.x, bw / 2 + 10, W - bw / 2 - 10), y = H * 0.24;
      g.fillStyle = '#fff3c4'; roundRect(g, x - bw / 2, y - bh / 2, bw, bh, bh / 2); g.fill();
      g.strokeStyle = '#e08a00'; g.lineWidth = 4; g.stroke();
      this._text(g, '옆 사람과 한 걸음 떨어져요', x, y, bh * 0.45, '#8a4b00', null);
      g.restore();
    }
    if (this.state === 'lobby') {
      // 두 손 번쩍 게이지
      const k = this.raiseK || 0;
      if (k > 0) {
        g.strokeStyle = '#ffd23f'; g.lineWidth = u * 0.012; g.lineCap = 'round';
        g.beginPath(); g.arc(W / 2, H * 0.5, u * 0.08, -Math.PI / 2, -Math.PI / 2 + k * 6.283); g.stroke();
        this._text(g, '시작!', W / 2, H * 0.5, u * 0.035, '#fff', '#1d4f86', 0.18);
      }
    }
  }

  _text(g, s, x, y, size, fill, stroke, sw = 0.14) {
    g.font = `900 ${Math.round(size)}px ${FONT}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round';
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = size * sw * 2; g.strokeText(s, x, y); }
    g.fillStyle = fill; g.fillText(s, x, y);
  }
}

function pickShape() {
  const n = (ART.shapes || []).map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
  return n.length ? n[(Math.random() * n.length) | 0] : -1;
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill();
}
function heart(g, x, y, s, c) {
  g.fillStyle = c; g.strokeStyle = '#ffffff'; g.lineWidth = s * 0.18;
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
  g.fill(); g.stroke();
}
function lighten(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(v + (255 - v) * k);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
