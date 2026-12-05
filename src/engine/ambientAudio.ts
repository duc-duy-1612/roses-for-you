/**
 * Dual-mode Romantic Soundtrack Engine:
 * 1. Automatically detects and plays any custom audio file (.mp3, .m4a, .wav, .ogg)
 *    placed inside `src/assets/music/` with smooth fade-in/out and seamless looping.
 * 2. When no custom file is present, performs an original twilight anime-inspired
 *    grand piano composition (D-flat major, 74 BPM) with procedural hall reverb.
 */

const customMusicModules = import.meta.glob<string>(
  '../assets/music/*.{mp3,wav,ogg,m4a}',
  { eager: true, query: '?url', import: 'default' },
);

const CUSTOM_TRACK_URL: string | null = Object.values(customMusicModules)[0] ?? null;
/** Start playback at 0:55 (climax/chorus section of Love Story Piano Cover) */
const CUSTOM_TRACK_START_SEC = 55;

interface PianoNoteEvent {
  /** Beat offset from start of 32-beat (8-bar) loop */
  beat: number;
  /** MIDI note number */
  midi: number;
  /** Duration in beats */
  dur: number;
  /** Soft expressive velocity 0..1 */
  vel: number;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Original starry anime-ballad piano arrangement in D-flat major (Gbmaj9 -> Ab6 -> Fm7 -> Bbm9 -> Gbmaj9 -> Ab -> Dbmaj9).
 * Sparkling high-register arpeggios + lyrical singing melody inspired by Makoto Shinkai twilight piano scores.
 */
function buildTwilightPianoScore(): PianoNoteEvent[] {
  const notes: PianoNoteEvent[] = [];

  // 8-bar progression (32 beats total at 76 BPM ≈ 25.2s seamless loop)
  // Left-hand warm rolling arpeggios (root - 5th - 9th - 3rd/10th)
  const chords: Array<{ startBeat: number; bass: number[]; arp: number[] }> = [
    // Bar 1: Gbmaj9 (Gb2, Db3, Ab3, Bb3, F4)
    { startBeat: 0, bass: [42, 49], arp: [54, 56, 58, 65, 58, 56] },
    // Bar 2: Ab6 (Ab2, Eb3, Ab3, C4, F4)
    { startBeat: 4, bass: [44, 51], arp: [56, 60, 63, 65, 63, 60] },
    // Bar 3: Fm7 (F2, C3, Eb3, Ab3, C4)
    { startBeat: 8, bass: [41, 48], arp: [53, 56, 60, 63, 60, 56] },
    // Bar 4: Bbm9 (Bb2, F3, Ab3, C4, Db4)
    { startBeat: 12, bass: [46, 53], arp: [58, 60, 61, 65, 61, 60] },
    // Bar 5: Gbmaj9
    { startBeat: 16, bass: [42, 49], arp: [54, 58, 61, 65, 61, 58] },
    // Bar 6: Ab(add9)
    { startBeat: 20, bass: [44, 51], arp: [56, 60, 63, 68, 63, 60] },
    // Bar 7: Dbmaj9 (Db2, Ab2, Eb3, F3, Ab3)
    { startBeat: 24, bass: [37, 44], arp: [51, 53, 56, 61, 65, 61] },
    // Bar 8: Dbmaj7 -> Absus4 turnaround
    { startBeat: 28, bass: [37, 44], arp: [53, 56, 60, 63, 61, 56] },
  ];

  for (const c of chords) {
    notes.push({ beat: c.startBeat, midi: c.bass[0], dur: 3.8, vel: 0.42 });
    notes.push({ beat: c.startBeat + 0.5, midi: c.bass[1], dur: 3.2, vel: 0.34 });
    c.arp.forEach((m, idx) => {
      notes.push({
        beat: c.startBeat + 1.0 + idx * 0.5,
        midi: m,
        dur: 2.2,
        vel: 0.24 + (idx === 3 ? 0.08 : 0),
      });
    });
  }

  // Right-hand shimmering starlight ostinato & soaring lyrical melody
  const melody: PianoNoteEvent[] = [
    // Bar 1-2: Delicate high starlight sparkle
    { beat: 0.0, midi: 77, dur: 1.8, vel: 0.44 }, // F5
    { beat: 1.5, midi: 75, dur: 1.2, vel: 0.38 }, // Eb5
    { beat: 2.5, midi: 73, dur: 1.8, vel: 0.42 }, // Db5
    { beat: 4.0, midi: 75, dur: 2.2, vel: 0.46 }, // Eb5
    { beat: 6.0, midi: 73, dur: 1.2, vel: 0.38 }, // Db5
    { beat: 7.0, midi: 72, dur: 1.4, vel: 0.4 },  // C5

    // Bar 3-4: Gentle yearning rise
    { beat: 8.0, midi: 73, dur: 2.0, vel: 0.45 }, // Db5
    { beat: 10.0, midi: 77, dur: 1.8, vel: 0.48 }, // F5
    { beat: 11.5, midi: 80, dur: 1.5, vel: 0.52 }, // Ab5
    { beat: 12.5, midi: 77, dur: 2.2, vel: 0.46 }, // F5
    { beat: 14.5, midi: 75, dur: 1.8, vel: 0.42 }, // Eb5

    // Bar 5-6: Emotional swell (matches rose bloom moment!)
    { beat: 16.0, midi: 82, dur: 2.0, vel: 0.54 }, // Bb5
    { beat: 17.5, midi: 80, dur: 1.4, vel: 0.48 }, // Ab5
    { beat: 18.5, midi: 77, dur: 1.8, vel: 0.46 }, // F5
    { beat: 20.0, midi: 80, dur: 2.4, vel: 0.52 }, // Ab5
    { beat: 22.0, midi: 75, dur: 1.4, vel: 0.42 }, // Eb5
    { beat: 23.0, midi: 77, dur: 1.4, vel: 0.44 }, // F5

    // Bar 7-8: Warm luminous resolution & shimmering high bell notes
    { beat: 24.0, midi: 73, dur: 3.4, vel: 0.5 },  // Db5
    { beat: 25.5, midi: 80, dur: 2.2, vel: 0.34 }, // Ab5 sparkle
    { beat: 26.5, midi: 85, dur: 2.6, vel: 0.38 }, // Db6 starlight
    { beat: 28.0, midi: 80, dur: 2.2, vel: 0.42 }, // Ab5
    { beat: 29.5, midi: 77, dur: 1.8, vel: 0.38 }, // F5
    { beat: 30.5, midi: 75, dur: 1.8, vel: 0.36 }, // Eb5
  ];

  notes.push(...melody);
  notes.sort((a, b) => a.beat - b.beat);
  return notes;
}

const TWILIGHT_SCORE = buildTwilightPianoScore();
const LOOP_BEATS = 32;
const SECONDS_PER_BEAT = 60 / 76; // 76 BPM tender anime ballad tempo

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private customAudio: HTMLAudioElement | null = null;
  private customFadeTimer: number | null = null;
  private hasStartedCustomOnce = false;

  private schedulerTimer: number | null = null;
  private nextLoopStart = 0;
  private nextNoteIndex = 0;
  private enabled = false;

  public hasCustomTrack(): boolean {
    return CUSTOM_TRACK_URL !== null;
  }

  public preload(): void {
    if (typeof window !== 'undefined' && CUSTOM_TRACK_URL) {
      this.ensureCustomAudio();
    }
  }

  private createHallImpulse(ctx: AudioContext, durationSec = 2.6, decay = 2.4): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.42;
      }
    }
    return buffer;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createHallImpulse(this.ctx);
      const reverbWet = this.ctx.createGain();
      reverbWet.gain.value = 0.42;
      this.reverbNode.connect(reverbWet);
      reverbWet.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private fadeCustomAudio(targetVolume: number, durationMs: number, pauseAtZero = false): void {
    const audio = this.customAudio;
    if (!audio) return;
    if (this.customFadeTimer !== null) {
      window.clearInterval(this.customFadeTimer);
      this.customFadeTimer = null;
    }

    const steps = 20;
    const stepMs = Math.max(16, durationMs / steps);
    const startVol = audio.volume;
    let step = 0;

    this.customFadeTimer = window.setInterval(() => {
      step++;
      const p = Math.min(1, step / steps);
      audio.volume = Math.max(0, Math.min(1, startVol + (targetVolume - startVol) * p));
      if (p >= 1) {
        if (this.customFadeTimer !== null) {
          window.clearInterval(this.customFadeTimer);
          this.customFadeTimer = null;
        }
        if (pauseAtZero && targetVolume <= 0.001) {
          audio.pause();
        }
      }
    }, stepMs);
  }

  private ensureCustomAudio(): HTMLAudioElement | null {
    if (!CUSTOM_TRACK_URL) return null;
    if (!this.customAudio) {
      const audio = new Audio(CUSTOM_TRACK_URL);
      audio.preload = 'auto';
      audio.volume = 0;

      const seekToStartOffset = () => {
        if (this.hasStartedCustomOnce) return;
        const target = Number.isFinite(audio.duration)
          ? Math.min(CUSTOM_TRACK_START_SEC, Math.max(0, audio.duration - 2))
          : CUSTOM_TRACK_START_SEC;
        try {
          audio.currentTime = target;
        } catch {
          // Ignore if seekable range not ready yet
        }
      };

      audio.addEventListener('loadedmetadata', seekToStartOffset);
      // Seamless loop back to 0:55 instead of 0:00 when the track finishes
      audio.addEventListener('ended', () => {
        if (!this.enabled) return;
        audio.currentTime = CUSTOM_TRACK_START_SEC;
        void audio.play().catch(() => {
          // Playback guard
        });
      });

      this.customAudio = audio;
    }
    return this.customAudio;
  }

  public setEnabled(next: boolean): boolean {
    this.enabled = next;

    // Mode 1: Custom MP3/WAV/M4A dropped into src/assets/music/
    if (CUSTOM_TRACK_URL) {
      const audio = this.ensureCustomAudio();
      if (!audio) return false;

      if (next) {
        const startPlay = () => {
          if (!this.hasStartedCustomOnce) {
            const target = Number.isFinite(audio.duration)
              ? Math.min(CUSTOM_TRACK_START_SEC, Math.max(0, audio.duration - 2))
              : CUSTOM_TRACK_START_SEC;
            if (audio.currentTime < target - 0.5) {
              try {
                audio.currentTime = target;
              } catch {
                // Will seek on loadedmetadata
              }
            }
            this.hasStartedCustomOnce = true;
          }
          void audio.play().catch(() => {
            // Browser blocked playback before gesture
          });
          this.fadeCustomAudio(0.65, 1400, false);
        };

        if (audio.readyState >= 1) {
          startPlay();
        } else {
          const onReady = () => {
            audio.removeEventListener('loadedmetadata', onReady);
            if (this.enabled) startPlay();
          };
          audio.addEventListener('loadedmetadata', onReady);
          audio.load();
        }
      } else {
        this.fadeCustomAudio(0, 450, true);
      }
      return this.enabled;
    }

    // Mode 2: Built-in Twilight Anime Grand Piano Sequencer
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    const now = ctx.currentTime;
    if (next) {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.45, now, 0.45);
      this.startSequencer(ctx);
    } else {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
      this.stopSequencer();
    }
    return this.enabled;
  }

  private startSequencer(ctx: AudioContext): void {
    if (this.schedulerTimer !== null) return;
    this.nextLoopStart = ctx.currentTime + 0.08;
    this.nextNoteIndex = 0;

    const scheduleAheadSec = 0.28;
    const tick = () => {
      if (!this.enabled || !this.ctx) return;
      const horizon = this.ctx.currentTime + scheduleAheadSec;

      while (true) {
        const ev = TWILIGHT_SCORE[this.nextNoteIndex];
        const noteTime = this.nextLoopStart + ev.beat * SECONDS_PER_BEAT;
        if (noteTime > horizon) break;

        this.triggerPianoNote(this.ctx, ev.midi, noteTime, ev.dur * SECONDS_PER_BEAT, ev.vel);

        this.nextNoteIndex++;
        if (this.nextNoteIndex >= TWILIGHT_SCORE.length) {
          this.nextNoteIndex = 0;
          this.nextLoopStart += LOOP_BEATS * SECONDS_PER_BEAT;
        }
      }
    };

    tick();
    this.schedulerTimer = window.setInterval(tick, 90);
  }

  private stopSequencer(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  /** Synthesizes a warm acoustic grand piano tone with felt hammer softening + natural overtones */
  private triggerPianoNote(
    ctx: AudioContext,
    midi: number,
    time: number,
    durationSec: number,
    velocity: number,
  ): void {
    if (!this.masterGain || !this.reverbNode) return;

    const freq = midiToFreq(midi);
    const noteGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    // Felt-piano brightness sweep: softly bright at attack, mellow as note sustains
    const peakCutoff = Math.min(5200, freq * (4.2 + velocity * 3.0));
    filter.frequency.setValueAtTime(peakCutoff, time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.45), time + durationSec * 0.85);
    filter.Q.value = 0.7;

    const peak = velocity * 0.26;
    noteGain.gain.setValueAtTime(0.0001, time);
    noteGain.gain.linearRampToValueAtTime(peak, time + 0.016);
    noteGain.gain.exponentialRampToValueAtTime(peak * 0.42, time + 0.26);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, time + durationSec + 0.55);

    // 3 warm acoustic piano partials (fundamental + detuned shimmer + octave harmonic)
    const partials: Array<{ mult: number; detune: number; type: OscillatorType; gain: number }> = [
      { mult: 1.0, detune: -2.0, type: 'triangle', gain: 0.65 },
      { mult: 1.0, detune: 2.0, type: 'sine', gain: 0.55 },
      { mult: 2.0, detune: 0.5, type: 'sine', gain: 0.18 },
    ];

    const stopAt = time + durationSec + 0.6;
    for (const p of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = p.type;
      osc.frequency.setValueAtTime(freq * p.mult, time);
      osc.detune.setValueAtTime(p.detune, time);
      g.gain.value = p.gain;
      osc.connect(g);
      g.connect(filter);
      osc.start(time);
      osc.stop(stopAt);
    }

    filter.connect(noteGain);
    noteGain.connect(this.masterGain);
    noteGain.connect(this.reverbNode);
  }

  /** Delicate starlight bell accent when transitioning stages (only in synthesized mode) */
  public playStageCue(stage: 'vortex' | 'name' | 'flower'): void {
    if (!this.enabled || CUSTOM_TRACK_URL) return;
    const ctx = this.ctx;
    if (!ctx) return;

    const now = ctx.currentTime + 0.03;
    const arps: Record<'vortex' | 'name' | 'flower', number[]> = {
      vortex: [68, 73, 77, 80], // Ab4 Db5 F5 Ab5
      name: [73, 77, 80, 85],   // Db5 F5 Ab5 Db6
      flower: [77, 80, 82, 85], // F5 Ab5 Bb5 Db6
    };
    arps[stage].forEach((midi, idx) => {
      this.triggerPianoNote(ctx, midi, now + idx * 0.11, 2.2, 0.26);
    });
  }

  public dispose(): void {
    this.stopSequencer();
    if (this.customFadeTimer !== null) {
      window.clearInterval(this.customFadeTimer);
      this.customFadeTimer = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio = null;
    }
    this.hasStartedCustomOnce = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
