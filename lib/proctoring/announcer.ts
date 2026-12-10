/**
 * Alarm + voice announcer for exam proctoring.
 *
 * The siren is synthesised with the Web Audio API (no asset, instant start).
 * The spoken lines are pre-rendered Kokoro clips under `/public/audio/proctor`,
 * so nothing has to be downloaded or inferred while an exam is running.
 *
 * Browsers refuse to start audio without a user gesture, so `unlock()` must be
 * called from a click (the exam's "Test alarm" button, or the first tap on the
 * page). Until then `soundBlocked` is reported to the UI.
 */

const CLIP_PATH = "/audio/proctor";

/** Largest countdown the clips cover; exams allow up to 60 seconds. */
export const MAX_COUNT_CLIP = 60;

/** Voice gain above 1.0 makes the spoken countdown louder than the browser's HTML audio maximum. */
const VOICE_GAIN = 2.5;

export function numberClip(value: number) {
  const clamped = Math.min(MAX_COUNT_CLIP, Math.max(1, Math.round(value)));
  return `count-${clamped}`;
}

export class ProctoringAnnouncer {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenOscillators: OscillatorNode[] = [];
  private sirenLfo: OscillatorNode | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private finishCurrent: (() => void) | null = null;
  private unlocked = false;
  private blocked = false;
  private destroyed = false;

  get soundBlocked() {
    return this.blocked;
  }

  /** True once a user gesture has started the AudioContext successfully. */
  get isUnlocked() {
    return this.unlocked;
  }

  /** Must be called from a user gesture. Safe to call repeatedly. */
  async unlock(): Promise<boolean> {
    if (this.destroyed || typeof window === "undefined") return false;
    try {
      if (!this.ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctor) return false;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = 1;
        this.master.connect(this.ctx.destination);

        const limiter = this.ctx.createDynamicsCompressor();
        limiter.threshold.value = -6;
        limiter.ratio.value = 12;
        limiter.connect(this.master);

        this.voiceGain = this.ctx.createGain();
        this.voiceGain.gain.value = VOICE_GAIN;
        this.voiceGain.connect(limiter);
      }

      if (this.ctx.state === "suspended") {
        await this.ctx.resume();
      }

      // A one-sample silent buffer is the reliable way to prime the context.
      const buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.ctx.destination);
      source.start(0);

      this.unlocked = this.ctx.state === "running";
      if (this.unlocked) this.blocked = false;
      return this.unlocked;
    } catch {
      this.blocked = true;
      return false;
    }
  }

  startSiren() {
    if (this.destroyed) return;
    if (!this.ctx || !this.master || this.ctx.state !== "running") {
      this.blocked = true;
      return;
    }
    if (this.sirenOscillators.length > 0) return;

    const now = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.5, now + 0.12);
    gain.connect(this.master);

    const low = this.ctx.createOscillator();
    low.type = "sawtooth";
    low.frequency.value = 640;
    const high = this.ctx.createOscillator();
    high.type = "square";
    high.frequency.value = 960;

    const lfo = this.ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 2.2;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(low.frequency);
    lfoGain.connect(high.frequency);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1100;
    filter.Q.value = 0.7;

    low.connect(filter);
    high.connect(filter);
    filter.connect(gain);

    low.start();
    high.start();
    lfo.start();

    this.sirenOscillators = [low, high];
    this.sirenLfo = lfo;
    this.sirenGain = gain;
  }

  stopSiren() {
    const ctx = this.ctx;
    const gain = this.sirenGain;
    const oscillators = this.sirenOscillators;
    const lfo = this.sirenLfo;

    this.sirenOscillators = [];
    this.sirenLfo = null;
    this.sirenGain = null;

    if (!ctx || !gain) return;
    const now = ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.15);
    } catch {
      // The context may already be closed.
    }
    window.setTimeout(() => {
      for (const oscillator of oscillators) {
        try {
          oscillator.stop();
          oscillator.disconnect();
        } catch {
          // Already stopped.
        }
      }
      try {
        lfo?.stop();
        lfo?.disconnect();
        gain.disconnect();
      } catch {
        // Already disconnected.
      }
    }, 200);
  }

  private duck(active: boolean) {
    if (!this.ctx || !this.sirenGain) return;
    const now = this.ctx.currentTime;
    try {
      this.sirenGain.gain.cancelScheduledValues(now);
      this.sirenGain.gain.setValueAtTime(this.sirenGain.gain.value, now);
      this.sirenGain.gain.linearRampToValueAtTime(
        active ? 0.12 : 0.5,
        now + 0.1,
      );
    } catch {
      // Ignore a closed context.
    }
  }

  private stopCurrentAudio() {
    const audio = this.currentAudio;
    this.currentAudio = null;
    if (audio) {
      try {
        audio.pause();
        audio.src = "";
      } catch {
        // Ignore.
      }
    }
    const finish = this.finishCurrent;
    this.finishCurrent = null;
    finish?.();
  }

  /**
   * Plays one pre-rendered clip. Resolves true when it finished (or was
   * replaced), false when the browser blocked playback.
   */
  play(name: string, options?: { duck?: boolean; timeoutMs?: number }) {
    if (this.destroyed || typeof window === "undefined") {
      return Promise.resolve(false);
    }

    const duck = options?.duck ?? true;
    const timeoutMs = options?.timeoutMs ?? 6000;

    this.stopCurrentAudio();

    const audio = new Audio(`${CLIP_PATH}/${name}.mp3`);
    audio.preload = "auto";
    audio.volume = 1;
    this.currentAudio = audio;
    if (duck) this.duck(true);

    let source: MediaElementAudioSourceNode | null = null;
    if (this.ctx && this.voiceGain && this.ctx.state === "running") {
      try {
        source = this.ctx.createMediaElementSource(audio);
        source.connect(this.voiceGain);
      } catch {
        source = null;
      }
    }

    return new Promise<boolean>((resolve) => {
      let settled = false;
      let timer: number | null = null;
      let finishCurrent: () => void = () => undefined;

      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (timer !== null) window.clearTimeout(timer);
        if (this.currentAudio === audio) this.currentAudio = null;
        if (this.finishCurrent === finishCurrent) this.finishCurrent = null;
        if (duck) this.duck(false);
        source?.disconnect();
        resolve(ok);
      };

      finishCurrent = () => finish(false);
      this.finishCurrent = finishCurrent;

      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      timer = window.setTimeout(() => finish(true), timeoutMs);

      void audio.play().catch(() => {
        this.blocked = true;
        finish(false);
      });
    });
  }

  /** Stops the siren and any clip immediately (used when the student returns). */
  stopAll() {
    this.stopCurrentAudio();
    this.stopSiren();
  }

  destroy() {
    this.destroyed = true;
    this.stopAll();
    try {
      void this.ctx?.close();
    } catch {
      // Ignore.
    }
    this.ctx = null;
    this.master = null;
  }
}
