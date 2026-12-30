// Synthesized Web Audio FX — crisp, subtle strategy-game audio cues with mute support

class SoundManager {
  private ctx: AudioContext | null = null;
  public muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('wn2_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    try {
      localStorage.setItem('wn2_muted', val ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.05,
    delay = 0,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click(): void {
    this.tone(520, 0.055, 'triangle', 0.025);
  }

  turn(): void {
    this.tone(330, 0.09, 'sine', 0.03);
    this.tone(440, 0.12, 'sine', 0.028, 0.05);
  }

  coin(): void {
    this.tone(660, 0.09, 'triangle', 0.04);
    this.tone(880, 0.14, 'triangle', 0.035, 0.06);
  }

  diplomacy(): void {
    this.tone(392, 0.14, 'sine', 0.04);
    this.tone(523.25, 0.18, 'sine', 0.04, 0.08);
    this.tone(659.25, 0.24, 'sine', 0.035, 0.16);
  }

  alert(): void {
    this.tone(240, 0.16, 'sawtooth', 0.032);
    this.tone(200, 0.22, 'sawtooth', 0.032, 0.14);
  }

  war(): void {
    this.tone(140, 0.26, 'sawtooth', 0.045, 0, 90);
    this.tone(110, 0.34, 'square', 0.025, 0.12, 70);
  }

  victory(): void {
    this.tone(392, 0.18, 'triangle', 0.045, 0);
    this.tone(523.25, 0.18, 'triangle', 0.045, 0.12);
    this.tone(659.25, 0.2, 'triangle', 0.045, 0.24);
    this.tone(783.99, 0.42, 'triangle', 0.05, 0.36);
  }

  peacefulUnion(): void {
    this.tone(293.66, 0.22, 'triangle', 0.045, 0);
    this.tone(392.0, 0.22, 'triangle', 0.045, 0.14);
    this.tone(493.88, 0.24, 'triangle', 0.045, 0.28);
    this.tone(587.33, 0.36, 'sine', 0.05, 0.42);
    this.tone(783.99, 0.55, 'sine', 0.04, 0.56);
  }

  techUnlock(): void {
    this.tone(523.25, 0.08, 'sine', 0.035, 0);
    this.tone(659.25, 0.09, 'sine', 0.035, 0.07);
    this.tone(1046.5, 0.26, 'triangle', 0.04, 0.14);
  }

  chapterAdvance(): void {
    this.tone(220, 0.35, 'triangle', 0.04, 0);
    this.tone(329.63, 0.42, 'triangle', 0.04, 0.15);
    this.tone(440, 0.55, 'sine', 0.045, 0.3);
  }

  electionResult(won: boolean): void {
    if (won) {
      this.tone(329.63, 0.18, 'triangle', 0.05, 0);
      this.tone(440, 0.18, 'triangle', 0.05, 0.13);
      this.tone(554.37, 0.2, 'triangle', 0.05, 0.26);
      this.tone(659.25, 0.5, 'triangle', 0.055, 0.4);
    } else {
      this.tone(293.66, 0.28, 'sawtooth', 0.03, 0);
      this.tone(261.63, 0.32, 'sawtooth', 0.03, 0.2);
      this.tone(196, 0.5, 'triangle', 0.04, 0.4);
    }
  }
}

export const sound = new SoundManager();
