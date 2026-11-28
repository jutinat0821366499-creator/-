class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.12,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playCardSelect(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(540 * jitter, 0.07, 'triangle', 0.07, 0, 660 * jitter);
  }

  public playCardDraw(): void {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone(340 * jitter, 0.1, 'sine', 0.09, 0, 480 * jitter);
  }

  public playCardAction(): void {
    this.playTone(440, 0.1, 'triangle', 0.1, 0, 587);
    this.playTone(659, 0.12, 'triangle', 0.08, 0.06, 784);
  }

  public playNope(): void {
    this.playTone(220, 0.16, 'sawtooth', 0.12, 0, 110);
    this.playTone(165, 0.18, 'square', 0.08, 0.05, 95);
  }

  public playAttack(): void {
    this.playTone(330, 0.11, 'sawtooth', 0.1, 0, 440);
    this.playTone(440, 0.14, 'sawtooth', 0.1, 0.09, 587);
  }

  public playSeeFuture(): void {
    this.playTone(587, 0.16, 'sine', 0.08, 0);
    this.playTone(740, 0.16, 'sine', 0.08, 0.08);
    this.playTone(880, 0.24, 'sine', 0.09, 0.16);
  }

  public playDefuse(): void {
    this.playTone(523, 0.14, 'triangle', 0.11, 0);
    this.playTone(659, 0.14, 'triangle', 0.11, 0.09);
    this.playTone(784, 0.24, 'sine', 0.12, 0.18);
  }

  public playExplosion(): void {
    this.playTone(150, 0.45, 'sawtooth', 0.2, 0, 38);
    this.playTone(95, 0.55, 'square', 0.16, 0.04, 30);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.11, idx * 0.1);
    });
  }
}

export const soundFX = new SoundEngine();
