import type { Gender } from '../types/game';
import { assetUrl } from '../utils/assetUrl';

export function buildWordRequestSrc(
  clipKey: string,
  slow: boolean,
  voiceGender?: Gender,
): string {
  const base = clipKey.includes('_') ? clipKey : `${clipKey}_req`;
  const stem = slow
    ? base.endsWith('_req')
      ? `${base.slice(0, -4)}_slow`
      : `${base}_slow`
    : base;
  return voiceGender
    ? `/audio/words/${stem}_${voiceGender}.mp3`
    : `/audio/words/${stem}.mp3`;
}

const FEMALE_IT_VOICE_HINTS = [
  'elsa',
  'isabella',
  'alice',
  'federica',
  'giulia',
  'paola',
  'silvia',
  'chiara',
  'sofia',
  'bianca',
  'cosima',
  'samantha',
  'female',
];

const MALE_IT_VOICE_HINTS = [
  'diego',
  'giuseppe',
  'luca',
  'marco',
  'matteo',
  'paolo',
  'giovanni',
  'lorenzo',
  'emanuele',
  'cosimo',
  'male',
];

export interface SpeechSegment {
  src: string;
  slowSrc?: string;
  fallbackText: string;
  voiceGender?: Gender;
  tag?: string;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private activeVoiceSources: AudioBufferSourceNode[] = [];
  private activeVoiceStopHandlers: Array<() => void> = [];
  private voiceAnalyser: AnalyserNode | null = null;
  private voiceAnalyserBuf: Uint8Array<ArrayBuffer> | null = null;
  private bufferCache = new Map<string, AudioBuffer>();
  private pendingDecodes = new Map<string, Promise<AudioBuffer | null>>();
  private visibilityBound = false;
  private playSeq = 0;
  private muted = false;

  unlock(): void {
    if (typeof window === 'undefined') return;

    // Configure iOS Audio Session so game audio bypasses the hardware silent switch
    // while avoiding HTMLMediaElement so Now Playing triggers only at the OS audio-session level.
    if (typeof navigator !== 'undefined') {
      const nav = navigator as Navigator & {
        audioSession?: { type: string };
      };
      if (nav.audioSession) {
        try {
          nav.audioSession.type = 'playback';
        } catch {
          // Ignore on browsers that restrict audioSession mutation
        }
      }
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.metadata = null;
          navigator.mediaSession.playbackState = 'none';
        } catch {
          // Ignore
        }
      }
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.visibilityBound && typeof document !== 'undefined') {
      this.visibilityBound = true;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopVoice();
          if (this.ctx && this.ctx.state === 'running') {
            void this.ctx.suspend();
          }
        }
      });
    }
  }

  setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute) {
      this.stopVoice();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  stopVoice(): void {
    this.playSeq += 1;
    this.stopActiveVoice();
  }

  hasLiveVoiceAnalyser(): boolean {
    return Boolean(this.voiceAnalyser && this.voiceAnalyserBuf);
  }

  getVoiceEnergy(): number {
    if (!this.voiceAnalyser || !this.voiceAnalyserBuf) {
      return 0;
    }
    this.voiceAnalyser.getByteTimeDomainData(this.voiceAnalyserBuf);
    let sumSq = 0;
    for (let i = 0; i < this.voiceAnalyserBuf.length; i++) {
      const normalized = (this.voiceAnalyserBuf[i] - 128) / 128;
      sumSq += normalized * normalized;
    }
    const rms = Math.sqrt(sumSq / this.voiceAnalyserBuf.length);
    const gated = Math.max(0, rms - 0.015) * 4.2;
    return Math.min(1, gated);
  }

  private stopActiveVoice(): void {
    this.voiceAnalyser = null;
    const handlers = this.activeVoiceStopHandlers.splice(0);
    for (const stopHandler of handlers) {
      try {
        stopHandler();
      } catch {
        // Ignore cleanup errors
      }
    }

    const sources = this.activeVoiceSources.splice(0);
    for (const source of sources) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // Ignore if already stopped
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancel errors
      }
    }
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) this.unlock();
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private async loadAudioBuffer(src: string, ctx: AudioContext): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(src);
    if (cached) return cached;

    const existing = this.pendingDecodes.get(src);
    if (existing) return existing;

    const promise = (async () => {
      try {
        const res = await fetch(src);
        if (!res.ok) return null;
        const arrBuf = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrBuf.slice(0));
        this.bufferCache.set(src, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.pendingDecodes.delete(src);
      }
    })();

    this.pendingDecodes.set(src, promise);
    return promise;
  }

  private createItalianUtterance(
    fallbackText: string,
    rate = 1.0,
    voiceGender?: Gender,
  ): SpeechSynthesisUtterance {
    const utter = new SpeechSynthesisUtterance(fallbackText);
    utter.lang = 'it-IT';
    utter.rate = rate;
    if (voiceGender && typeof window.speechSynthesis.getVoices === 'function') {
      const itVoices = window.speechSynthesis
        .getVoices()
        .filter((v) => v.lang.toLowerCase().startsWith('it'));
      const hints = voiceGender === 'f' ? FEMALE_IT_VOICE_HINTS : MALE_IT_VOICE_HINTS;
      const matched = itVoices.find((v) => {
        const name = v.name.toLowerCase();
        return hints.some((h) => name.includes(h));
      });
      if (matched) {
        utter.voice = matched;
      } else {
        utter.pitch = voiceGender === 'm' ? 0.88 : 1.08;
      }
    }
    return utter;
  }

  private speakFallback(
    fallbackText: string,
    rate = 1.0,
    voiceGender?: Gender,
  ): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = this.createItalianUtterance(fallbackText, rate, voiceGender);
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore fallback errors
    }
  }

  private speakFallbackAsync(
    fallbackText: string,
    rate: number,
    voiceGender: Gender | undefined,
    seq: number,
  ): Promise<void> {
    if (
      this.muted ||
      seq !== this.playSeq ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      let settled = false;
      let timerId: number | undefined;

      const finish = () => {
        if (settled) return;
        settled = true;
        if (timerId !== undefined) {
          window.clearTimeout(timerId);
        }
        const idx = this.activeVoiceStopHandlers.indexOf(finish);
        if (idx >= 0) this.activeVoiceStopHandlers.splice(idx, 1);
        resolve();
      };

      this.activeVoiceStopHandlers.push(finish);
      const safetyMs = Math.max(2500, Math.round(fallbackText.length * (rate < 0.9 ? 130 : 95) + 1200));
      timerId = window.setTimeout(finish, safetyMs);

      try {
        window.speechSynthesis.cancel();
        const utter = this.createItalianUtterance(fallbackText, rate, voiceGender);
        utter.onend = finish;
        utter.onerror = finish;
        window.speechSynthesis.speak(utter);
      } catch {
        finish();
      }
    });
  }

  private async playDecodedBufferAndWait(
    ctx: AudioContext,
    buffer: AudioBuffer,
    rate: number,
    seq: number,
  ): Promise<void> {
    if (seq !== this.playSeq || this.muted) return;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      return;
    }
    if (seq !== this.playSeq || this.muted) return;

    await new Promise<void>((resolve) => {
      let settled = false;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = 0.95;

      let analyser: AnalyserNode | null = null;
      try {
        analyser = typeof ctx.createAnalyser === 'function' ? ctx.createAnalyser() : null;
        if (analyser) {
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.5;
          source.connect(gain);
          gain.connect(analyser);
          analyser.connect(ctx.destination);
          this.voiceAnalyser = analyser;
          if (!this.voiceAnalyserBuf || this.voiceAnalyserBuf.length !== analyser.fftSize) {
            this.voiceAnalyserBuf = new Uint8Array(new ArrayBuffer(analyser.fftSize));
          }
        } else {
          source.connect(gain).connect(ctx.destination);
        }
      } catch {
        if (this.voiceAnalyser === analyser) {
          this.voiceAnalyser = null;
        }
        analyser = null;
        try {
          source.disconnect();
          gain.disconnect();
        } catch {
          // Ignore disconnect errors while falling back
        }
        source.connect(gain).connect(ctx.destination);
      }

      const finish = () => {
        if (settled) return;
        settled = true;
        if (analyser && this.voiceAnalyser === analyser) {
          this.voiceAnalyser = null;
        }
        const srcIdx = this.activeVoiceSources.indexOf(source);
        if (srcIdx >= 0) this.activeVoiceSources.splice(srcIdx, 1);
        const hIdx = this.activeVoiceStopHandlers.indexOf(finish);
        if (hIdx >= 0) this.activeVoiceStopHandlers.splice(hIdx, 1);
        try {
          source.disconnect();
          gain.disconnect();
          analyser?.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        resolve();
      };

      this.activeVoiceSources.push(source);
      this.activeVoiceStopHandlers.push(finish);
      source.onended = finish;

      try {
        source.start(0);
      } catch {
        finish();
      }
    });
  }

  private waitWithCancel(ms: number, seq: number): Promise<void> {
    if (ms <= 0 || seq !== this.playSeq || this.muted) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      let settled = false;
      let timerId: number | undefined;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (timerId !== undefined && typeof window !== 'undefined') {
          window.clearTimeout(timerId);
        }
        const idx = this.activeVoiceStopHandlers.indexOf(finish);
        if (idx >= 0) this.activeVoiceStopHandlers.splice(idx, 1);
        resolve();
      };
      this.activeVoiceStopHandlers.push(finish);
      timerId = window.setTimeout(finish, ms);
    });
  }

  async playSpeechSequence(
    segments: SpeechSegment[],
    options?: {
      slow?: boolean;
      pauseMs?: number;
      onSegmentChange?: (tag: string | null) => void;
    },
  ): Promise<void> {
    this.stopVoice();
    const seq = this.playSeq;
    const slow = Boolean(options?.slow);
    const pauseMs = options?.pauseMs ?? 260;
    const onSegmentChange = options?.onSegmentChange;

    if (this.muted || segments.length === 0) {
      onSegmentChange?.(null);
      return;
    }

    const ctx = this.ensureCtx();
    if (!ctx) {
      onSegmentChange?.(null);
      return;
    }

    try {
      for (let i = 0; i < segments.length; i++) {
        if (seq !== this.playSeq || this.muted) break;
        const seg = segments[i];

        let buffer: AudioBuffer | null = null;
        let rate = 1.0;

        if (slow && seg.slowSrc) {
          buffer = await this.loadAudioBuffer(assetUrl(seg.slowSrc), ctx);
          if (!buffer) {
            buffer = await this.loadAudioBuffer(assetUrl(seg.src), ctx);
            rate = 0.78;
          }
        } else {
          buffer = await this.loadAudioBuffer(assetUrl(seg.src), ctx);
          rate = slow ? 0.78 : 1.0;
        }

        if (seq !== this.playSeq || this.muted) break;

        onSegmentChange?.(seg.tag ?? null);

        if (buffer) {
          await this.playDecodedBufferAndWait(ctx, buffer, rate, seq);
        } else {
          await this.speakFallbackAsync(
            seg.fallbackText,
            slow ? 0.78 : 1.0,
            seg.voiceGender,
            seq,
          );
        }

        if (seq !== this.playSeq || this.muted) break;

        if (i < segments.length - 1 && pauseMs > 0) {
          await this.waitWithCancel(pauseMs, seq);
        }
      }
    } finally {
      if (seq === this.playSeq) {
        onSegmentChange?.(null);
      }
    }
  }

  async playClip(
    src: string,
    rate = 1.0,
    fallbackText?: string,
    voiceGender?: Gender,
  ): Promise<void> {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const resolvedSrc = assetUrl(src);
    const seq = ++this.playSeq;
    const buffer = await this.loadAudioBuffer(resolvedSrc, ctx);
    if (seq !== this.playSeq || this.muted) return;

    if (buffer) {
      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        this.stopActiveVoice();
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        const gain = ctx.createGain();
        gain.gain.value = 0.95;
        source.connect(gain).connect(ctx.destination);
        source.onended = () => {
          const idx = this.activeVoiceSources.indexOf(source);
          if (idx >= 0) this.activeVoiceSources.splice(idx, 1);
          source.disconnect();
          gain.disconnect();
        };
        this.activeVoiceSources.push(source);
        source.start(0);
        return;
      } catch {
        // Fall through to speechSynthesis fallback
      }
    }

    if (fallbackText) {
      this.speakFallback(fallbackText, rate, voiceGender);
    }
  }

  playWordRequest(
    clipKey: string,
    rateOrSlow: number | boolean = 1.0,
    fallbackText?: string,
    voiceGender?: Gender,
  ): void {
    const isSlow = typeof rateOrSlow === 'boolean' ? rateOrSlow : rateOrSlow < 0.9;
    const src = buildWordRequestSrc(clipKey, isSlow, voiceGender);
    void this.playClip(src, 1.0, fallbackText, voiceGender);
  }

  async playOrderSequence(
    clips: Array<{ clipKey: string; fallbackText: string }>,
    slow = false,
    voiceGender?: Gender,
  ): Promise<void> {
    if (clips.length === 0) return;
    if (clips.length === 1) {
      this.playWordRequest(clips[0].clipKey, slow, clips[0].fallbackText, voiceGender);
      return;
    }

    const ctx = this.ensureCtx();
    if (!ctx) return;

    const seq = ++this.playSeq;
    const buffers: Array<{ buf: AudioBuffer | null; fallbackText: string }> = [];
    for (const clip of clips) {
      const src = buildWordRequestSrc(clip.clipKey, slow, voiceGender);
      const buf = await this.loadAudioBuffer(assetUrl(src), ctx);
      buffers.push({ buf, fallbackText: clip.fallbackText });
    }
    if (seq !== this.playSeq || this.muted) return;

    if (buffers.every((b) => Boolean(b.buf))) {
      let offset = ctx.currentTime + 0.02;
      this.stopActiveVoice();
      for (let i = 0; i < buffers.length; i++) {
        const b = buffers[i].buf!;
        const source = ctx.createBufferSource();
        source.buffer = b;
        const gain = ctx.createGain();
        gain.gain.value = 0.95;
        source.connect(gain).connect(ctx.destination);
        source.onended = () => {
          const idx = this.activeVoiceSources.indexOf(source);
          if (idx >= 0) this.activeVoiceSources.splice(idx, 1);
          source.disconnect();
          gain.disconnect();
        };
        this.activeVoiceSources.push(source);
        source.start(offset);
        offset += b.duration + 0.14;
      }
      return;
    }

    const combinedFallback = clips.map((c) => c.fallbackText).join(' e ');
    this.speakFallback(combinedFallback, slow ? 0.78 : 1.0, voiceGender);
  }

  playWordSolo(wordId: string, fallbackText?: string, slow = false): void {
    const suffix = slow ? '_word_slow' : '_word';
    void this.playClip(`/audio/words/${wordId}${suffix}.mp3`, 1.0, fallbackText);
  }

  playAdjectiveSolo(adjId: string, fallbackText?: string, slow = false): void {
    const suffix = slow ? '_word_slow' : '_word';
    void this.playClip(`/audio/words/adj_${adjId}${suffix}.mp3`, 1.0, fallbackText);
  }

  playExampleSentence(clipUrl: string, fallbackText?: string): void {
    void this.playClip(clipUrl, 1.0, fallbackText);
  }

  playReaction(
    key: 'grazie' | 'perfetto' | 'bravo' | 'matto' | 'wrong_1' | 'wrong_2' | 'walkoff',
    gender: Gender,
  ): void {
    void this.playClip(`/audio/phrases/${key}_${gender}.mp3`, 1.0);
  }

  playTypeTick(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680 + Math.random() * 110, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.025);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  playConjure(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playBell(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const partials = [
      { f: 1180, a: 0.14, d: 0.55 },
      { f: 2360, a: 0.06, d: 0.35 },
      { f: 3540, a: 0.03, d: 0.22 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, now);
      gain.gain.setValueAtTime(p.a, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + p.d);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.d + 0.02);
    }
  }

  playPickup(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.06);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playMultiItemChime(step: number, total: number): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const idx = Math.min(Math.max(step - 1, 0), notes.length - 1);
    const freq = notes[idx];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);

    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(freq * 2, now);
    shimmerGain.gain.setValueAtTime(0.001, now);
    shimmerGain.gain.linearRampToValueAtTime(step >= total ? 0.045 : 0.03, now + 0.015);
    shimmerGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    shimmer.connect(shimmerGain).connect(ctx.destination);
    shimmer.start(now);
    shimmer.stop(now + 0.22);
  }

  playStampDuplicate(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(210, now);
    thump.frequency.exponentialRampToValueAtTime(95, now + 0.045);
    thumpGain.gain.setValueAtTime(0.09, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    thump.connect(thumpGain).connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.055);

    const sparkleStart = now + 0.035;
    const sparkle = ctx.createOscillator();
    const sparkleGain = ctx.createGain();
    sparkle.type = 'sine';
    sparkle.frequency.setValueAtTime(660, sparkleStart);
    sparkle.frequency.exponentialRampToValueAtTime(880, sparkleStart + 0.11);
    sparkleGain.gain.setValueAtTime(0.001, sparkleStart);
    sparkleGain.gain.linearRampToValueAtTime(0.06, sparkleStart + 0.015);
    sparkleGain.gain.exponentialRampToValueAtTime(0.001, sparkleStart + 0.115);
    sparkle.connect(sparkleGain).connect(ctx.destination);
    sparkle.start(sparkleStart);
    sparkle.stop(sparkleStart + 0.12);
  }

  playModifierStamp(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(230, now);
    thump.frequency.exponentialRampToValueAtTime(105, now + 0.045);
    thumpGain.gain.setValueAtTime(0.09, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    thump.connect(thumpGain).connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.055);

    const chimeStart = now + 0.03;
    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(740, chimeStart);
    chime.frequency.exponentialRampToValueAtTime(987.77, chimeStart + 0.11);
    chimeGain.gain.setValueAtTime(0.001, chimeStart);
    chimeGain.gain.linearRampToValueAtTime(0.06, chimeStart + 0.015);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, chimeStart + 0.115);
    chime.connect(chimeGain).connect(ctx.destination);
    chime.start(chimeStart);
    chime.stop(chimeStart + 0.12);
  }

  playBoxWrap(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp filtered noise burst evoking brown kraft paper fold
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * 0.11));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp((-i / sampleCount) * 3.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.Q.setValueAtTime(1.1, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.11, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    noise.connect(filter).connect(noiseGain).connect(ctx.destination);
    noise.start(now);

    // Warm dual cardboard parcel seal tap
    [0.055, 0.115].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + offset;
      osc.frequency.setValueAtTime(idx === 0 ? 220 : 290, t);
      osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 115 : 155, t + 0.045);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.055);
    });
  }

  playDiscard(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Paper crumple sweep + soft bin thump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(82, now + 0.11);
    gain.gain.setValueAtTime(0.095, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playCounterThud(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.075);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playCoin(combo = 1): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchBoost = Math.min(combo - 1, 6) * 45;
    const tones = [987.77 + pitchBoost, 1318.51 + pitchBoost];
    tones.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  playWrong(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [330, 260];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, t + 0.08);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  playCustomerArrive(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 783.99];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.035, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  }

  playWalkOff(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 293.66];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.12;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  playDayComplete(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  playComboHarmony(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [659.25, 783.99, 987.77, 1318.51];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  playRainWipe(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * 0.09));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1400, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  playFerryHorn(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [138.59, 174.61].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  playCelebration(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.085, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  playInvalidStamp(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.09);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }
}

export const soundEngine = new SoundEngine();
