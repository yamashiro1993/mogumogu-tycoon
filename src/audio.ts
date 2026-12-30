import type { Settings } from './state';

const semi = (n: number) => 523.25 * 2 ** (n / 12); // C5基準

/** 効果音もBGMもすべてWeb Audio APIで合成 */
export class Sound {
  private ctx: AudioContext | null = null; private se!: GainNode; private bgm!: GainNode;
  private last: Record<string, number> = {}; private nextNote = 0; private step = 0;
  tune: number[] = [0, 4, 7, 9]; tempo = 110; fever = false;

  constructor(private set: Settings) {
    const wake = () => this.unlock();
    for (const e of ['pointerup', 'keydown', 'touchend']) window.addEventListener(e, wake, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) void this.ctx.suspend(); else { this.nextNote = 0; void this.ctx.resume(); } });
    setInterval(() => this.music(), 90);
  }
  private unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        const comp = this.ctx.createDynamicsCompressor(); comp.connect(this.ctx.destination);
        this.se = this.ctx.createGain(); this.bgm = this.ctx.createGain(); this.se.connect(comp); this.bgm.connect(comp);
        this.apply();
      }
      if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume().catch(() => {});
    } catch { this.ctx = null; }
  }
  setSettings(s: Settings) { this.set = s; this.apply(); }
  apply() {
    if (!this.ctx) return;
    this.se.gain.value = this.set.mute || !this.set.se ? 0 : 0.55;
    this.bgm.gain.value = this.set.mute || !this.set.bgm ? 0 : 0.2;
  }
  private tone(f: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, at = 0, to = f, out = this.se) {
    const c = this.ctx!, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  private noise(dur: number, vol: number, freq: number, at = 0) {
    const c = this.ctx!, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(this.se); s.start(c.currentTime + at);
  }
  private arp(ns: number[], gap: number, dur: number, type: OscillatorType, vol: number) { ns.forEach((n, i) => this.tone(semi(n), dur, type, vol, i * gap)); }

  play(name: 'coin' | 'vipCoin' | 'levelUp' | 'unlock' | 'milestone' | 'upgrade' | 'cookDone' | 'instant' | 'order' | 'clear' | 'fever' | 'fly' | 'vip' | 'cheer' | 'tap' | 'error' | 'shake' | 'open' | 'gem' | 'relocate', p = 0) {
    if (!this.ctx || this.ctx.state !== 'running' || this.set.mute || !this.set.se) return;
    const now = performance.now(), gap = { coin: 85, cookDone: 130, order: 160, levelUp: 35, instant: 200 }[name as string] ?? 40;
    if (now - (this.last[name] ?? -1e9) < gap) return;
    this.last[name] = now;
    switch (name) {
      case 'coin': this.tone(semi(16), 0.07, 'square', 0.05); this.tone(semi(21), 0.2, 'square', 0.05, 0.06); break;
      case 'vipCoin': this.arp([12, 16, 19, 24, 28], 0.05, 0.2, 'square', 0.07); break;
      case 'levelUp': this.tone(semi(Math.min(24, p * 0.6)), 0.12, 'triangle', 0.24, 0, semi(Math.min(31, 7 + p * 0.6))); break;
      case 'unlock': this.arp([0, 7, 12, 16], 0.07, 0.25, 'triangle', 0.22); this.noise(0.2, 0.15, 3000); break;
      case 'milestone': this.arp([0, 4, 7, 12, 16, 19, 24], 0.06, 0.35, 'triangle', 0.2); this.arp([12, 16, 24], 0.12, 0.3, 'square', 0.05); break;
      case 'upgrade': this.arp([4, 9, 16], 0.07, 0.24, 'triangle', 0.24); break;
      case 'cookDone': this.tone(semi(19), 0.3, 'sine', 0.13); this.tone(semi(31), 0.2, 'sine', 0.05); break;
      case 'instant': this.tone(700, 0.16, 'sawtooth', 0.06, 0, 2400); break;
      case 'order': this.tone(semi(7), 0.05, 'sine', 0.1); this.tone(semi(12), 0.07, 'sine', 0.1, 0.05); break;
      case 'clear': [[0, 4, 7], [5, 9, 12], [7, 11, 14], [12, 16, 19]].forEach((ch, i) => ch.forEach((n) => this.tone(semi(n), i === 3 ? 1.2 : 0.28, 'triangle', 0.13, i * 0.22))); this.noise(0.6, 0.12, 5000, 0.66); break;
      case 'fever': this.tone(200, 0.5, 'sawtooth', 0.1, 0, 1600); [0, 1, 2].forEach((i) => this.arp([12 + i * 4], 0, 0.5, 'square', 0.05)); break;
      case 'fly': this.arp([24, 28, 31, 36, 31, 36], 0.045, 0.22, 'square', 0.07); break;
      case 'vip': this.arp([7, 12, 16], 0.09, 0.3, 'triangle', 0.18); break;
      case 'cheer': this.tone(500, 0.13, 'square', 0.06, 0, 1000); break;
      case 'tap': this.tone(620, 0.05, 'sine', 0.12, 0, 760); break;
      case 'error': this.tone(190, 0.12, 'square', 0.06, 0, 140); break;
      case 'shake': [0, 0.12, 0.24, 0.36, 0.48].forEach((a) => this.noise(0.07, 0.3, 700, a)); break;
      case 'open': this.noise(0.25, 0.2, 2500); this.arp([[0, 7, 12], [0, 4, 7, 12, 16], [0, 4, 7, 12, 16, 19, 24], [0, 4, 7, 11, 12, 16, 19, 23, 24, 28, 31]][p] ?? [0], 0.06, 0.4, 'triangle', 0.2); break;
      case 'gem': this.arp([19, 26], 0.06, 0.3, 'sine', 0.16); break;
      case 'relocate': this.tone(110, 0.9, 'sawtooth', 0.09, 0, 190); this.noise(0.8, 0.15, 400); break;
    }
  }

  private music() {
    if (!this.ctx || this.ctx.state !== 'running' || this.set.mute || !this.set.bgm) { this.nextNote = 0; return; }
    const now = this.ctx.currentTime, beat = 60 / (this.tempo * (this.fever ? 1.3 : 1)) / 2;
    if (this.nextNote < now) this.nextNote = now + 0.05;
    while (this.nextNote < now + 0.25) {
      const i = this.step++, at = this.nextNote - now, bar = Math.floor(i / 8) % 4, root = [0, 5, -3, 7][bar] - 12;
      const n = this.tune[(i + (bar === 3 ? 3 : 0)) % this.tune.length];
      if (i % 8 !== 3 && !(bar === 1 && i % 2)) this.tone(semi(n), beat * 1.7, 'triangle', 0.16, at, semi(n), this.bgm);
      if (i % 4 === 0) this.tone(semi(root - 12), beat * 2.6, 'sine', 0.42, at, semi(root - 12), this.bgm);
      if (i % 4 === 2) for (const k of [0, 7]) this.tone(semi(root + k), beat * 0.8, 'triangle', 0.09, at, semi(root + k), this.bgm);
      this.nextNote += beat;
    }
  }
}
