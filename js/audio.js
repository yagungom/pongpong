// 효과음: 파일 없이 Web Audio 로 그때그때 만들어 냄 (퐁·통·펑·딩동)
let ctx = null, master = null;
export const sound = { on: localStorage.getItem('pong.sound') !== '0' };

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function tone({ f0, f1 = f0, dur = 0.15, type = 'sine', vol = 0.4, at = 0, attack = 0.005 }) {
  if (!ctx || !sound.on) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

// 녹음 목소리: 받아서 풀어 둔 소리를 이어서 틂. 못 틀면 null (그때는 기기 음성으로)
const clips = new Map();
export function loadClip(url) {
  if (!ctx) return null;
  if (!clips.has(url)) {
    const p = fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b));
    p.catch(() => clips.delete(url));
    clips.set(url, p);
  }
  return clips.get(url);
}
export async function playClips(urls, stillWanted) {
  if (!ctx) return null;
  try {
    const bufs = await Promise.all(urls.map(loadClip));
    if (!stillWanted()) return null;
    let t = ctx.currentTime;
    const nodes = bufs.map((b) => {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b; g.gain.value = 1.4; s.connect(g); g.connect(master);
      s.start(t); t += b.duration;
      return s;
    });
    return { stop() { for (const s of nodes) s.stop(); } };
  } catch { return null; }
}

let noiseBuf = null;
function noise({ dur = 0.2, vol = 0.4, at = 0, freq = 1200, q = 0.8, type = 'bandpass' }) {
  if (!ctx || !sound.on) return;
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t); s.stop(t + dur + 0.02);
}

export const sfx = {
  // 손맛: 낮은 '퍽' 위에 짧은 '착' (p = 세기 0~1). 다른 소리와 겹쳐서 맞는 느낌을 더함
  pow(p = 0.5) {
    tone({ f0: 150 + p * 50, f1: 55, dur: 0.1 + p * 0.06, type: 'sine', vol: 0.2 + p * 0.25 });
    noise({ dur: 0.05, vol: 0.1 + p * 0.14, freq: 3000, q: 1 });
  },
  // 풍선 치기: 친 횟수가 늘수록 음이 조금씩 올라감 (도레미 반복)
  pong(n = 0, big = 1) {
    const scale = [523, 587, 659, 698, 784, 880, 988, 1047];
    const f = scale[n % scale.length] / Math.sqrt(big);
    tone({ f0: f * 0.55, f1: f * 1.1, dur: 0.11, type: 'sine', vol: 0.5 });
    tone({ f0: f * 1.1, f1: f * 0.8, dur: 0.16, type: 'triangle', vol: 0.18, at: 0.02 });
    noise({ dur: 0.06, vol: 0.18, freq: 500, q: 1.2 });
  },
  boing() { // 아이 쪽 바닥에서 통! 튀어 오름
    tone({ f0: 180, f1: 520, dur: 0.28, type: 'sine', vol: 0.45 });
    tone({ f0: 360, f1: 900, dur: 0.22, type: 'triangle', vol: 0.12, at: 0.04 });
  },
  pop() { // 바닥에 닿아 펑
    noise({ dur: 0.22, vol: 0.7, freq: 1800, q: 0.5 });
    noise({ dur: 0.12, vol: 0.5, freq: 300, q: 0.7, type: 'lowpass' });
    tone({ f0: 300, f1: 80, dur: 0.2, type: 'square', vol: 0.08 });
  },
  warn() { tone({ f0: 660, f1: 640, dur: 0.09, type: 'square', vol: 0.06 }); },
  level() { // 열 번! 딩동댕
    [784, 988, 1175, 1568].forEach((f, i) => tone({ f0: f, dur: 0.22, type: 'triangle', vol: 0.3, at: i * 0.09 }));
  },
  grow() { tone({ f0: 300, f1: 900, dur: 0.6, type: 'sine', vol: 0.3 }); noise({ dur: 0.5, vol: 0.12, freq: 2500, q: 0.4 }); },
  beep(hi = false) { tone({ f0: hi ? 1046 : 660, dur: hi ? 0.35 : 0.14, type: 'sine', vol: 0.35 }); },
  end() { [784, 659, 523, 392].forEach((f, i) => tone({ f0: f, dur: 0.3, type: 'triangle', vol: 0.3, at: i * 0.16 })); },
  cheer() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f0: f, dur: 0.3, type: 'triangle', vol: 0.28, at: i * 0.08 })); },
  tick() { tone({ f0: 1200, dur: 0.04, type: 'sine', vol: 0.12 }); },
};
