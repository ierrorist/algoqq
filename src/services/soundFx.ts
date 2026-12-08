// Web Audio API synthesized sci-fi game sound effects (zero external audio dependencies)

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  click() {
    this.playTone(540, 0.06, 'triangle', 0.05);
  }

  step() {
    this.playTone(320, 0.08, 'sine', 0.06);
  }

  star() {
    this.playTone(660, 0.1, 'triangle', 0.08, 0);
    this.playTone(880, 0.14, 'triangle', 0.08, 0.08);
  }

  collect() {
    this.star();
  }

  error() {
    this.playTone(190, 0.18, 'sawtooth', 0.06, 0);
    this.playTone(150, 0.22, 'sawtooth', 0.05, 0.12);
  }

  unlock() {
    this.playTone(440, 0.09, 'sine', 0.07, 0);
    this.playTone(554, 0.09, 'sine', 0.07, 0.07);
    this.playTone(659, 0.16, 'triangle', 0.08, 0.14);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, 'triangle', 0.09, idx * 0.1);
    });
  }
}

export const soundFx = new SoundEngine();
