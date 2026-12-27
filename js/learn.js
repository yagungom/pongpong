// 따라 하기 (처음 한 번): 풍선 한 번 치기 → 떨어지기 전에 이어서 세 번 치기.  틀은 js/coach.js
//  준비 화면의 연습 풍선(천천히 떨어지고 바닥에서 통! 튀는 것)을 그대로 씀
import { Coach, at, clamp } from './coach.js';

export const KEY = 'pong.learned';
const CHAIN = 3; // 이어서 칠 횟수

export function startLearn(G, opts) {
  const touch = G.input === 'touch';
  let ball, last = 0, n = 0;
  G.state = 'learn'; G.balloons = []; G.combo = 0;
  const drop = (y) => () => { ball = G._newBalloon(G.W / 2, G.H * y, { practice: true }); G.balloons = [ball]; last = ball.hitAt; n = 0; };
  const count = () => {
    if (ball.hitAt !== last) {
      last = ball.hitAt; n++;
      G.texts.push({ x: ball.x, y: Math.max(G.H * 0.3, ball.y - ball.r * 1.4), t: 0, s: `${n}번!`, c: ball.c.dark, size: 0.06 });
    } else if (ball.y > G.floorY - ball.r * 1.2) n = 0; // 바닥에 닿으면 처음부터
  };
  const finger = touch ? () => ({ x: ball.x / G.W, y: (ball.y + ball.r * 0.35) / G.H }) : null;
  // 어린이가 두 손으로 풍선을 톡 쳐 올림
  const kid = (q) => {
    const up = at(q, 0.55, 0, 0.75, 1, 1.1, 1, 1.5, 0);
    return { shirt: '#ff6b5a', L: [-46, 40 - 118 * up], R: [46, 40 - 118 * up], face: up > 0.5 ? 'open' : 'smile' };
  };
  const prop = (c, q) => { // 머리 위에서 떨어졌다가 튀어 오르는 풍선
    const y = q < 0.7 ? -170 + 62 * (q / 0.7) ** 2 : -108 - 90 * clamp((q - 0.7) / 0.55, 0, 1);
    c.fillStyle = '#2f9dff'; c.strokeStyle = '#2b2140'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(0, y, 30, 35, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(-10, y - 13, 6, 9, 0.5, 0, 7); c.fill();
  };
  const common = { side: 'R', tick: count, finger, kid: touch ? null : kid, prop: touch ? null : prop, loop: 1.7, help: () => { n = CHAIN; } };
  const coach = G.coach = new Coach({ ...opts, key: KEY, input: G.input, here: () => touch || (G.bodies || []).length > 0, steps: [
    { ...common, id: touch ? 'hit-touch' : 'hit', say: touch ? '풍선을 톡 눌러요!' : '손으로 풍선을 쳐 올려요!', enter: drop(touch ? 0.35 : 0.25), done: () => n >= 1 },
    { ...common, id: 'chain', say: '떨어지기 전에 세 번 쳐요!', enter: () => { n = 0; last = ball.hitAt; }, done: () => n >= CHAIN },
  ] });
  return coach;
}
