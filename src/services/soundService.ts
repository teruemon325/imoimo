/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Modality } from "@google/genai";

class SoundManager {
  private ctx: AudioContext | null = null;
  private bgmOsc: OscillatorNode | null = null;
  private bgmGain: GainNode | null = null;
  private isMuted: boolean = false;
  private bgmPlaying: boolean = false;
  private ai: any = null;

  constructor() {
    // Lazy init ai
    if (typeof process !== 'undefined' && process.env.GEMINI_API_KEY) {
      this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
  }

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMute(mute: boolean) {
    this.isMuted = mute;
    if (this.bgmGain) {
      this.bgmGain.gain.setTargetAtTime(mute ? 0 : 0.05, this.ctx!.currentTime, 0.1);
    }
  }

  public playMove() {
    if (this.isMuted) return;
    this.initCtx();
    this.beep(660, 0.05, 'sine');
  }

  public playRotate() {
    if (this.isMuted) return;
    this.initCtx();
    this.beep(880, 0.05, 'triangle');
  }

  public playLock() {
    if (this.isMuted) return;
    this.initCtx();
    this.beep(220, 0.1, 'square', 0.1);
  }

  public playClear(combo: number = 1) {
    if (this.isMuted) return;
    this.initCtx();
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      setTimeout(() => {
        this.beep(freq * (1 + (combo - 1) * 0.1), 0.1, 'sine');
      }, i * 80);
    });
  }

  public playGameOver() {
    if (this.isMuted) return;
    this.initCtx();
    const freqs = [440, 349.23, 261.63]; // A4, F4, C4
    freqs.forEach((freq, i) => {
      setTimeout(() => {
        this.beep(freq, 0.3, 'sawtooth', 0.05);
      }, i * 200);
    });
    this.speak("おしまい！またあそぼうね！");
  }

  public playStart() {
    if (this.isMuted) return;
    this.initCtx();
    this.beep(523.25, 0.1, 'sine');
    setTimeout(() => this.beep(783.99, 0.2, 'sine'), 100);
    this.speak("いもいも！スタート！");
  }

  private beep(freq: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.1) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  public startBGM() {
    if (this.bgmPlaying) return;
    this.initCtx();
    this.bgmPlaying = true;
    
    this.bgmGain = this.ctx!.createGain();
    this.bgmGain.gain.setValueAtTime(this.isMuted ? 0 : 0.05, this.ctx!.currentTime);
    this.bgmGain.connect(this.ctx!.destination);

    const playNote = (freq: number, time: number, duration: number) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.1, time);
      g.gain.exponentialRampToValueAtTime(0.01, time + duration);
      osc.connect(g);
      g.connect(this.bgmGain!);
      osc.start(time);
      osc.stop(time + duration);
    };

    const melody = [
      261.63, 293.66, 329.63, 349.23, 392.00, 349.23, 329.63, 293.66, // C4 D4 E4 F4 G4 F4 E4 D4
      261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 261.63, 0      // C4 E4 G4 C5 G4 E4 C4 rest
    ];

    let nextTime = this.ctx!.currentTime;
    const step = 0.25;

    const scheduler = () => {
      if (!this.bgmPlaying) return;
      while (nextTime < this.ctx!.currentTime + 0.1) {
        const index = Math.floor(nextTime / step) % melody.length;
        const freq = melody[index];
        if (freq > 0) {
          playNote(freq, nextTime, step * 0.8);
        }
        nextTime += step;
      }
      setTimeout(scheduler, 50);
    };

    scheduler();
  }

  public stopBGM() {
    this.bgmPlaying = false;
  }

  private async speak(text: string) {
    if (this.isMuted || !this.ai) return;
    try {
      const response = await this.ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Say cheerfully and cutely: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' }, // Kore is a cute female voice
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
          // Assuming 16-bit PCM Little Endian
          bytes[i / 2] = binaryString.charCodeAt(i) | (binaryString.charCodeAt(i + 1) << 8);
        }

        this.initCtx();
        const audioBuffer = this.ctx!.createBuffer(1, bytes.length, 24000);
        const channelData = audioBuffer.getChannelData(0);
        for (let i = 0; i < bytes.length; i++) {
          channelData[i] = bytes[i] / 32768; // Convert Int16 to Float32
        }

        const source = this.ctx!.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(this.ctx!.destination);
        source.start();
      }
    } catch (e) {
      console.error("TTS Error:", e);
    }
  }
}

export const soundManager = new SoundManager();
