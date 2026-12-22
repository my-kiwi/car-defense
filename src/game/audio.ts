import { SONGS } from './constants';
import type { SongDef, TurretId } from './types';

const MAX_MUSIC_GAIN = 0.55;
const MAX_SFX_GAIN = 0.45;

export class GameAudio {
  private ac: AudioContext | null = null;
  private musicOut: GainNode | null = null;
  private sfxOut: GainNode | null = null;
  private bus: GainNode | null = null;
  private echo: DelayNode | null = null;
  private noise: AudioBuffer | null = null;
  private song: SongDef | null = null;
  private beat = 0;
  private due = 0;
  private intervalId: number | null = null;
  private isActiveWave = false;
  private musicMuted = false;
  private sfxMuted = false;
  private musicVolume = 0.5;
  private sfxVolume = 1;
  private lastShotSfx = new Map<string, number>();

  private effectiveMusicGain(): number {
    return this.musicMuted ? 0 : this.musicVolume * MAX_MUSIC_GAIN;
  }

  private effectiveSfxGain(): number {
    return this.sfxMuted ? 0 : this.sfxVolume * MAX_SFX_GAIN;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ac) {
      if (this.ac.state === 'suspended') {
        void this.ac.resume();
      }
      return this.ac;
    }

    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;

    const ac = new Ctx();
    this.ac = ac;

    const comp = ac.createDynamicsCompressor();
    comp.connect(ac.destination);

    this.musicOut = ac.createGain();
    this.musicOut.gain.value = this.effectiveMusicGain();
    this.musicOut.connect(comp);

    this.sfxOut = ac.createGain();
    this.sfxOut.gain.value = this.effectiveSfxGain();
    this.sfxOut.connect(comp);

    this.echo = ac.createDelay(1);
    const fb = ac.createGain();
    const lp = ac.createBiquadFilter();
    fb.gain.value = 0.34;
    lp.frequency.value = 2400;
    this.echo.connect(lp);
    lp.connect(fb);
    fb.connect(this.echo);
    lp.connect(this.musicOut);

    this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = Math.random() * 2 - 1;
    }

    this.intervalId = window.setInterval(() => {
      if (!this.song || !this.ac || this.ac.state !== 'running') return;
      if (this.due < this.ac.currentTime) this.due = this.ac.currentTime + 0.05;
      const stepDur = 15 / this.song.bpm;
      while (this.due < this.ac.currentTime + 0.15) {
        this.bar16(this.beat++, this.due, stepDur);
        this.due += stepDur;
      }
    }, 25);

    return ac;
  }

  private amp(t: number, v: number, att: number, dur: number, dest: AudioNode): GainNode {
    const g = this.ac!.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + att);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    g.connect(dest);
    return g;
  }

  private tone(
    t: number,
    n: number,
    dur: number,
    type: OscillatorType,
    v: number,
    cut: number,
    att = 0.008,
    send = 0,
  ): void {
    if (!this.ac || !this.bus) return;
    const o = this.ac.createOscillator();
    const f = this.ac.createBiquadFilter();
    const g = this.amp(t, v, att, dur, this.bus);
    o.type = type;
    o.frequency.value = 440 * 2 ** ((n - 69) / 12);
    f.frequency.value = cut;
    o.connect(f);
    f.connect(g);
    if (send && this.echo) {
      const s = this.ac.createGain();
      s.gain.value = send;
      g.connect(s);
      s.connect(this.echo);
    }
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private hiss(t: number, freq: number, v: number, dur: number, dest: AudioNode | null = this.bus): void {
    if (!this.ac || !this.noise || !dest) return;
    const s = this.ac.createBufferSource();
    const f = this.ac.createBiquadFilter();
    s.buffer = this.noise;
    f.type = 'highpass';
    f.frequency.value = freq;
    s.connect(f);
    f.connect(this.amp(t, v, 0.002, dur, dest));
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  private kick(t: number, v: number): void {
    if (!this.ac || !this.bus) return;
    const o = this.ac.createOscillator();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    o.connect(this.amp(t, v, 0.003, 0.24, this.bus));
    o.start(t);
    o.stop(t + 0.26);
  }

  private bar16(n: number, t: number, d: number): void {
    const S = this.song;
    if (!S) return;
    const i = n % 16;
    const bar = n >> 4;
    const ch = S.chords[bar % 4];
    const part = (bar >> 2) % 4;
    const loud = this.isActiveWave ? 1 : 0.45;

    if (!i) {
      for (const s of ch) {
        for (const x of [-0.08, 0.08]) {
          this.tone(t, S.root + s + x, d * 17, 'sawtooth', 0.025, 1000, d * 5);
        }
      }
    }
    if (S.bass[i] === 'x') this.tone(t, S.root + ch[0] - 24, d * 2, 'sawtooth', 0.2, 480);
    if (S.arp[i] === 'x') this.tone(t, S.root + ch[(i >> 1) % ch.length] + 12, d * 2.5, S.wave, 0.055, S.cut, 0.005, 0.4);
    const m = S.mel[(bar % 4) * 8 + i / 2];
    if (part % 2 && m !== undefined) this.tone(t, S.root + m + 12, d * 3.5, S.lead, 0.085, S.cut, 0.02, 0.5);
    if (bar < 2) return;
    if (S.kick[i] === 'x' && part !== 2) this.kick(t, 0.7 * loud);
    if (S.snare[i] === 'x') this.hiss(t, 1500, 0.25 * loud, 0.17);
    if (S.hat[i] === 'x') this.hiss(t, 8000, 0.1 * loud, 0.05);
  }

  playSong(levelIndex: number): void {
    const ac = this.ensureContext();
    if (!ac || !this.musicOut || !this.echo) return;

    if (this.bus) {
      const old = this.bus;
      old.gain.setTargetAtTime(0, ac.currentTime, 0.12);
      window.setTimeout(() => old.disconnect(), 900);
    }
    this.bus = ac.createGain();
    this.bus.connect(this.musicOut);
    this.song = SONGS[levelIndex] ?? SONGS[0];
    this.echo.delayTime.value = 45 / this.song.bpm;
    this.beat = 0;
    this.due = ac.currentTime + 0.1;
  }

  setWaveActive(active: boolean): void {
    this.isActiveWave = active;
  }

  setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (this.musicOut) this.musicOut.gain.value = this.effectiveMusicGain();
  }

  setSfxMuted(muted: boolean): void {
    this.sfxMuted = muted;
    if (this.sfxOut) this.sfxOut.gain.value = this.effectiveSfxGain();
  }

  setMusicVolume(volume: number): void {
    this.musicVolume = Math.min(1, Math.max(0, volume));
    if (this.musicOut) this.musicOut.gain.value = this.effectiveMusicGain();
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = Math.min(1, Math.max(0, volume));
    if (this.sfxOut) this.sfxOut.gain.value = this.effectiveSfxGain();
  }

  setPaused(paused: boolean): void {
    if (!this.ac) return;
    if (paused || document.hidden) {
      void this.ac.suspend();
    } else {
      void this.ac.resume();
    }
  }

  playSfx(type: 'build' | 'upgrade' | 'sell' | 'wave' | 'clear' | 'leak' | 'kill' | 'win' | 'lose'): void {
    if (this.sfxMuted) return;
    const ac = this.ac;
    if (!ac || ac.state !== 'running' || !this.sfxOut) return;
    const t = ac.currentTime;

    const blip = (f0: number, f1: number, dur: number, vol: number, wave: OscillatorType = 'triangle', offset = 0) => {
      const o = ac.createOscillator();
      o.type = wave;
      o.frequency.setValueAtTime(f0, t + offset);
      o.frequency.exponentialRampToValueAtTime(f1, t + offset + dur);
      o.connect(this.amp(t + offset, vol, 0.004, dur, this.sfxOut!));
      o.start(t + offset);
      o.stop(t + offset + dur + 0.02);
    };

    switch (type) {
      case 'build':
        blip(340, 520, 0.08, 0.25, 'triangle');
        blip(520, 680, 0.1, 0.2, 'triangle', 0.06);
        break;
      case 'upgrade':
        blip(440, 660, 0.09, 0.22, 'triangle');
        blip(660, 880, 0.12, 0.22, 'triangle', 0.07);
        blip(880, 1175, 0.15, 0.18, 'sine', 0.14);
        break;
      case 'sell':
        blip(640, 420, 0.1, 0.2, 'sine');
        break;
      case 'wave':
        blip(196, 294, 0.22, 0.28, 'sawtooth');
        blip(294, 392, 0.26, 0.22, 'triangle', 0.08);
        break;
      case 'clear':
        blip(523, 659, 0.12, 0.2, 'triangle', 0);
        blip(659, 784, 0.12, 0.2, 'triangle', 0.09);
        blip(784, 1046, 0.24, 0.22, 'triangle', 0.18);
        break;
      case 'kill':
        this.hiss(t, 900, 0.12, 0.09, this.sfxOut);
        blip(220, 85, 0.1, 0.14, 'square');
        break;
      case 'leak':
        blip(180, 65, 0.25, 0.35, 'sawtooth');
        break;
      case 'win':
        blip(523, 523, 0.14, 0.24, 'triangle', 0);
        blip(659, 659, 0.14, 0.24, 'triangle', 0.12);
        blip(784, 784, 0.14, 0.24, 'triangle', 0.24);
        blip(1046, 1046, 0.38, 0.28, 'triangle', 0.36);
        break;
      case 'lose':
        blip(280, 220, 0.2, 0.26, 'sawtooth', 0);
        blip(210, 150, 0.24, 0.26, 'sawtooth', 0.16);
        blip(140, 80, 0.38, 0.3, 'sawtooth', 0.34);
        break;
    }
  }

  playShot(id: TurretId): void {
    if (this.sfxMuted || !this.ac || this.ac.state !== 'running' || !this.sfxOut) return;
    const now = performance.now();
    const minGap = id === 'rapid' ? 85 : id === 'laser' ? 140 : 75;
    if (now - (this.lastShotSfx.get(id) ?? 0) < minGap) return;
    this.lastShotSfx.set(id, now);

    const t = this.ac.currentTime;
    const o = this.ac.createOscillator();
    if (id === 'rapid') {
      o.type = 'square';
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(180, t + 0.045);
      o.connect(this.amp(t, 0.06, 0.002, 0.05, this.sfxOut));
      o.start(t);
      o.stop(t + 0.06);
    } else if (id === 'frost') {
      o.type = 'sine';
      o.frequency.setValueAtTime(1180, t);
      o.frequency.exponentialRampToValueAtTime(720, t + 0.08);
      o.connect(this.amp(t, 0.07, 0.003, 0.09, this.sfxOut));
      o.start(t);
      o.stop(t + 0.1);
    } else if (id === 'cannon') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(135, t);
      o.frequency.exponentialRampToValueAtTime(34, t + 0.22);
      o.connect(this.amp(t, 0.34, 0.003, 0.24, this.sfxOut));
      o.start(t);
      o.stop(t + 0.26);
      this.hiss(t, 600, 0.16, 0.14, this.sfxOut);
    } else if (id === 'tesla') {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(920, t);
      o.frequency.exponentialRampToValueAtTime(240, t + 0.09);
      o.connect(this.amp(t, 0.09, 0.002, 0.1, this.sfxOut));
      o.start(t);
      o.stop(t + 0.11);
    } else {
      o.type = 'sine';
      o.frequency.setValueAtTime(660, t);
      o.frequency.exponentialRampToValueAtTime(880, t + 0.06);
      o.connect(this.amp(t, 0.05, 0.003, 0.07, this.sfxOut));
      o.start(t);
      o.stop(t + 0.08);
    }
  }

  dispose(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ac) {
      void this.ac.close();
      this.ac = null;
    }
  }
}
