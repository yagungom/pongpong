// 소리로 말해 주기 (브라우저 음성 합성). 인터넷으로 글자를 보내지 않는 기기 음성을 먼저 고름
// 음성이 없는 기기에서는 조용히 넘어가고, 화면 글자로 진행
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
let voice = null;
function pick() {
  const all = synth?.getVoices() || [];
  const ko = all.filter((v) => (v.lang || '').toLowerCase().replace('_', '-').startsWith('ko'));
  ko.sort((a, b) => (b.localService - a.localService));
  voice = ko[0] || null;
}
if (synth) { pick(); synth.addEventListener?.('voiceschanged', pick); }

export const speech = {
  on: localStorage.getItem('pong.voice') !== '0',
  _last: 0,
  // 너무 자주 말하면 시끄러워서, 급하지 않은 말은 1.2초 안에 또 말하지 않음
  say(text, { force = false, rate = 1.05, pitch = 1.15 } = {}) {
    if (!this.on || !synth) return;
    const now = performance.now();
    if (!force && now - this._last < 1200) return;
    this._last = now;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; if (voice) u.voice = voice;
      u.rate = rate; u.pitch = pitch; u.volume = 1;
      synth.speak(u); synth.resume?.();
    } catch { /* noop */ }
  },
  stop() { try { synth?.cancel(); } catch { /* noop */ } },
  unlock() {
    if (!synth || this._unlocked) return;
    this._unlocked = true;
    try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } catch { /* noop */ }
  },
};
