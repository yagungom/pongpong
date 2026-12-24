// 말소리: 미리 만든 목소리(assets/voice/<이름>.mp3)를 틀고, 없으면 기기 음성(Web Speech)으로 읽음
// 문장은 js/lines.js. 음성이 없는 기기에서는 조용히 넘어가고, 화면 글자로 진행
import { LINES } from './lines.js';
import { loadClip, playClips } from './audio.js';

const url = (id) => `assets/voice/${id}.mp3`;
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
let voice = null, have = new Set(), playing = null, token = 0;
function pick() {
  const all = synth?.getVoices() || [];
  const ko = all.filter((v) => (v.lang || '').toLowerCase().replace('_', '-').startsWith('ko'));
  ko.sort((a, b) => (b.localService - a.localService));
  voice = ko[0] || null;
}
if (synth) { pick(); synth.addEventListener?.('voiceschanged', pick); }
const listed = fetch('assets/voice/index.json').then((r) => (r.ok ? r.json() : null)).then((j) => { have = new Set(j?.files || []); }).catch(() => {});

export const speech = {
  on: localStorage.getItem('pong.voice') !== '0',
  _last: 0,
  // ids: 문장 이름. 여러 개면 이어서 말함 (['n10', 'more'] → "열 번! 풍선이 하나 더!")
  // 너무 자주 말하면 시끄러워서, 급하지 않은 말은 1.2초 안에 또 말하지 않음
  async say(ids, { force = false } = {}) {
    if (!this.on) return;
    const now = performance.now();
    if (!force && now - this._last < 1200) return;
    this._last = now;
    this.stop();
    const my = token, list = [].concat(ids);
    if (list.every((id) => have.has(id))) {
      const p = await playClips(list.map(url), () => my === token);   // 그 사이 다른 말이 시작됐으면 틀지 않음
      if (my !== token) return;
      if (p) { playing = p; return; }
    }
    if (!synth) return;
    try {
      const u = new SpeechSynthesisUtterance(list.map((id) => LINES[id]).join(' '));
      u.lang = 'ko-KR'; if (voice) u.voice = voice;
      u.rate = 1.05; u.pitch = 1.15; u.volume = 1;
      synth.speak(u); synth.resume?.();
    } catch { /* noop */ }
  },
  stop() { token++; playing?.stop(); playing = null; try { synth?.cancel(); } catch { /* noop */ } },
  unlock() {
    if (this._unlocked) return;
    this._unlocked = true;
    listed.then(() => { for (const id of have) loadClip(url(id))?.catch(() => {}); });   // 미리 받아 두어 바로 말하기
    if (!synth) return;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch { /* noop */ }
  },
};
