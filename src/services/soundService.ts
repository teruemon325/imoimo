/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * 100% Original, Royalty-Free Audio Synthesis Engine
 * All music and sound effects are mathematically generated in real-time
 * using the browser's standard Web Audio API oscillators and envelopes.
 * There are NO copyrighted third-party audio files or samples used.
 */

import { GoogleGenAI, Modality } from "@google/genai";

// Musical note frequencies (Hz) for composition
const NOTE = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98,
  REST: 0,
};

// Original 16-bar cute, cheerful children's toy-town melody
// Composed directly for "いもいも" (Potato Puyo)
const MELODY: { note: number; dur: number }[] = [
  // Measure 1 - 4: Cheerful bouncy intro
  { note: NOTE.E5, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 }, { note: NOTE.A5, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 },
  { note: NOTE.E5, dur: 0.5 }, { note: NOTE.C5, dur: 0.5 }, { note: NOTE.D5, dur: 0.75 }, { note: NOTE.REST, dur: 0.25 },
  { note: NOTE.D5, dur: 0.5 }, { note: NOTE.E5, dur: 0.5 }, { note: NOTE.F5, dur: 0.5 }, { note: NOTE.D5, dur: 0.5 },
  { note: NOTE.E5, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 }, { note: NOTE.C5, dur: 0.75 }, { note: NOTE.REST, dur: 0.25 },

  // Measure 5 - 8: Playful variation
  { note: NOTE.E5, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 }, { note: NOTE.C6, dur: 0.75 }, { note: NOTE.B5, dur: 0.25 },
  { note: NOTE.A5, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 }, { note: NOTE.E5, dur: 0.75 }, { note: NOTE.REST, dur: 0.25 },
  { note: NOTE.D5, dur: 0.5 }, { note: NOTE.E5, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 }, { note: NOTE.D5, dur: 0.5 },
  { note: NOTE.C5, dur: 1.0 }, { note: NOTE.REST, dur: 1.0 },

  // Measure 9 - 12: B Section - Cute energetic rhythm
  { note: NOTE.A5, dur: 0.5 }, { note: NOTE.A5, dur: 0.25 }, { note: NOTE.B5, dur: 0.25 }, { note: NOTE.C6, dur: 0.5 }, { note: NOTE.A5, dur: 0.5 },
  { note: NOTE.G5, dur: 0.5 }, { note: NOTE.E5, dur: 0.5 }, { note: NOTE.G5, dur: 0.75 }, { note: NOTE.REST, dur: 0.25 },
  { note: NOTE.F5, dur: 0.5 }, { note: NOTE.A5, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 }, { note: NOTE.E5, dur: 0.5 },
  { note: NOTE.D5, dur: 0.75 }, { note: NOTE.E5, dur: 0.25 }, { note: NOTE.D5, dur: 0.75 }, { note: NOTE.REST, dur: 0.25 },

  // Measure 13 - 16: Resolving to cute happy cadence
  { note: NOTE.E5, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 }, { note: NOTE.C6, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 },
  { note: NOTE.A5, dur: 0.5 }, { note: NOTE.C6, dur: 0.5 }, { note: NOTE.G5, dur: 0.75 }, { note: NOTE.REST, dur: 0.25 },
  { note: NOTE.D5, dur: 0.5 }, { note: NOTE.E5, dur: 0.5 }, { note: NOTE.G5, dur: 0.5 }, { note: NOTE.B4, dur: 0.5 },
  { note: NOTE.C5, dur: 1.5 }, { note: NOTE.REST, dur: 0.5 },
];

// Original Bass accompaniment track (walking toy bass)
const BASS: { note: number; dur: number }[] = [
  { note: NOTE.C3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.C4, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 },
  { note: NOTE.C3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.D3, dur: 0.5 },
  { note: NOTE.D3, dur: 0.5 }, { note: NOTE.A3, dur: 0.5 }, { note: NOTE.D4, dur: 0.5 }, { note: NOTE.A3, dur: 0.5 },
  { note: NOTE.C3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.C4, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 },

  { note: NOTE.C3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.A3, dur: 0.5 }, { note: NOTE.E3, dur: 0.5 },
  { note: NOTE.F3, dur: 0.5 }, { note: NOTE.C4, dur: 0.5 }, { note: NOTE.C3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 },
  { note: NOTE.G3, dur: 0.5 }, { note: NOTE.D3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.B3, dur: 0.5 },
  { note: NOTE.C3, dur: 1.0 }, { note: NOTE.G3, dur: 1.0 },

  { note: NOTE.F3, dur: 0.5 }, { note: NOTE.C4, dur: 0.5 }, { note: NOTE.F3, dur: 0.5 }, { note: NOTE.C4, dur: 0.5 },
  { note: NOTE.C3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.C4, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 },
  { note: NOTE.D3, dur: 0.5 }, { note: NOTE.A3, dur: 0.5 }, { note: NOTE.C3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 },
  { note: NOTE.G3, dur: 0.5 }, { note: NOTE.D4, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.F3, dur: 0.5 },

  { note: NOTE.C3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.E3, dur: 0.5 }, { note: NOTE.C3, dur: 0.5 },
  { note: NOTE.F3, dur: 0.5 }, { note: NOTE.C4, dur: 0.5 }, { note: NOTE.C3, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 },
  { note: NOTE.G3, dur: 0.5 }, { note: NOTE.D4, dur: 0.5 }, { note: NOTE.G3, dur: 0.5 }, { note: NOTE.B3, dur: 0.5 },
  { note: NOTE.C3, dur: 1.0 }, { note: NOTE.C4, dur: 1.0 },
];

class SoundManager {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private isMuted: boolean = false;
  private bgmPlaying: boolean = false;
  private scheduleTimer: number | null = null;
  private nextNoteTime: number = 0;
  private melodyIndex: number = 0;
  private nextBassTime: number = 0;
  private bassIndex: number = 0;
  private ai: any = null;

  constructor() {
    if (typeof process !== 'undefined' && process.env.GEMINI_API_KEY) {
      this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
  }

  private initCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 1.0, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMute(mute: boolean) {
    this.isMuted = mute;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 1.0, this.ctx.currentTime, 0.05);
    }
  }

  /**
   * Sound effect: Move piece (soft, cute bubble pop)
   */
  public playMove() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.04);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  /**
   * Sound effect: Rotate piece (playful chirp sweep)
   */
  public playRotate() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(987.77, now + 0.06);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.07);
  }

  /**
   * Sound effect: Lock piece / dirt row appearance (warm cute thud)
   */
  public playLock() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.09);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.1);
  }

  /**
   * Sound effect: Clear potato combo (sparkling cheerful bell arpeggio)
   */
  public playClear(combo: number = 1) {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const baseFreqs = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6, NOTE.G6];
    const pitchShift = Math.min(combo - 1, 6) * 0.08;
    const chordCount = Math.min(3 + combo, baseFreqs.length);

    for (let i = 0; i < chordCount; i++) {
      const startTime = this.ctx.currentTime + i * 0.055;
      const osc = this.ctx.createOscillator();
      const oscHarmonic = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      const freq = baseFreqs[i] * (1 + pitchShift);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      oscHarmonic.type = 'sine';
      oscHarmonic.frequency.setValueAtTime(freq * 2, startTime);

      gain.gain.setValueAtTime(0.13, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

      osc.connect(gain);
      oscHarmonic.connect(gain);
      gain.connect(this.masterGain);

      osc.start(startTime);
      oscHarmonic.start(startTime);
      osc.stop(startTime + 0.26);
      oscHarmonic.stop(startTime + 0.26);
    }
  }

  /**
   * Sound effect: Game Over (gentle whimsical melody)
   */
  public playGameOver() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const notes = [
      { f: NOTE.G4, t: 0.0, d: 0.18 },
      { f: NOTE.E4, t: 0.18, d: 0.18 },
      { f: NOTE.D4, t: 0.36, d: 0.22 },
      { f: NOTE.C4, t: 0.60, d: 0.45 },
    ];

    notes.forEach(({ f, t, d }) => {
      const startTime = this.ctx!.currentTime + t;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, startTime);

      gain.gain.setValueAtTime(0.12, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + d);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(startTime);
      osc.stop(startTime + d);
    });

    this.speak("おしまい！またあそぼうね！");
  }

  /**
   * Sound effect: Start game fanfare (cute welcoming chime)
   */
  public playStart() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    const fanfare = [
      { f: NOTE.C5, t: 0.0, d: 0.09 },
      { f: NOTE.E5, t: 0.09, d: 0.09 },
      { f: NOTE.G5, t: 0.18, d: 0.12 },
      { f: NOTE.C6, t: 0.30, d: 0.35 },
    ];

    fanfare.forEach(({ f, t, d }) => {
      const startTime = this.ctx!.currentTime + t;
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, startTime);

      gain.gain.setValueAtTime(0.14, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + d);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(startTime);
      osc.stop(startTime + d);
    });

    this.speak("いもいも！スタート！");
  }

  /**
   * Plays an original toy piano / music box tone for BGM melody
   */
  private playBgmMelodyNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.bgmGain || freq <= 0) return;

    // Primary bell oscillator
    const osc = this.ctx.createOscillator();
    // Warm sub overtone oscillator for music box color
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, time);

    const noteVolume = 0.08;
    gain.gain.setValueAtTime(noteVolume, time);
    // Envelope: immediate pluck, decay to sustain, release
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(this.bgmGain);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + duration);
    overtone.stop(time + duration);
  }

  /**
   * Plays a warm bass note for BGM
   */
  private playBgmBassNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.bgmGain || freq <= 0) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    const bassVolume = 0.07;
    gain.gain.setValueAtTime(bassVolume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration * 0.95);

    osc.connect(gain);
    gain.connect(this.bgmGain);

    osc.start(time);
    osc.stop(time + duration);
  }

  /**
   * Continuous background music scheduler
   * 100% synthesized in Web Audio API. 0 external samples or copyright.
   */
  public startBGM() {
    if (this.bgmPlaying) return;
    this.initCtx();
    if (!this.ctx || !this.masterGain) return;

    this.bgmPlaying = true;
    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
    this.bgmGain.connect(this.masterGain);

    const tempoBpm = 124;
    const beatSec = 60 / tempoBpm;

    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.nextBassTime = this.ctx.currentTime + 0.1;
    this.melodyIndex = 0;
    this.bassIndex = 0;

    const schedule = () => {
      if (!this.bgmPlaying || !this.ctx) return;

      const scheduleAhead = 0.2;
      const current = this.ctx.currentTime;

      // Schedule melody
      while (this.nextNoteTime < current + scheduleAhead) {
        const item = MELODY[this.melodyIndex % MELODY.length];
        const durationSec = item.dur * beatSec;

        if (item.note > 0) {
          this.playBgmMelodyNote(item.note, this.nextNoteTime, durationSec * 0.92);
        }

        this.nextNoteTime += durationSec;
        this.melodyIndex++;
      }

      // Schedule bass line
      while (this.nextBassTime < current + scheduleAhead) {
        const item = BASS[this.bassIndex % BASS.length];
        const durationSec = item.dur * beatSec;

        if (item.note > 0) {
          this.playBgmBassNote(item.note, this.nextBassTime, durationSec * 0.9);
        }

        this.nextBassTime += durationSec;
        this.bassIndex++;
      }

      this.scheduleTimer = window.setTimeout(schedule, 45);
    };

    schedule();
  }

  public stopBGM() {
    this.bgmPlaying = false;
    if (this.scheduleTimer !== null) {
      clearTimeout(this.scheduleTimer);
      this.scheduleTimer = null;
    }
  }

  /**
   * Speak friendly AI voice clip via Gemini TTS if API key is present
   */
  private async speak(text: string) {
    if (this.isMuted || !this.ai) return;
    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Say cheerfully and cutely in Japanese: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        const binaryString = atob(base64Audio);
        const len = binaryString.length;
        const bytes = new Int16Array(len / 2);
        for (let i = 0; i < len; i += 2) {
          bytes[i / 2] = binaryString.charCodeAt(i) | (binaryString.charCodeAt(i + 1) << 8);
        }

        this.initCtx();
        if (!this.ctx || !this.masterGain) return;

        const audioBuffer = this.ctx.createBuffer(1, bytes.length, 24000);
        const channelData = audioBuffer.getChannelData(0);
        for (let i = 0; i < bytes.length; i++) {
          channelData[i] = bytes[i] / 32768;
        }

        const source = this.ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.masterGain);
        source.start();
      }
    } catch {
      // Voice synthesis is optional; non-blocking fallback
    }
  }
}

export const soundManager = new SoundManager();
