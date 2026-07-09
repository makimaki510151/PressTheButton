import { MELODY_MOTIFS, ARPEGGIO_MOTIFS, BASS_PATTERNS, getMotifIndex } from './melodies.js';
import { getPerf } from './performance.js';

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0];
const CHORD_PROGRESSION = [
  [0, 2, 4], [1, 3, 4], [2, 4, 0], [3, 0, 2],
  [0, 2, 3], [2, 4, 1], [4, 3, 1], [1, 0, 4],
];

export class AudioEngine {
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {ConvolverNode | null} */
    this.reverb = null;
    /** @type {GainNode | null} */
    this.master = null;
    /** @type {GainNode | null} */
    this.delayGain = null;
    this.noteIndex = 0;
    this.chordIndex = 0;
    this.beatIndex = 0;
    this._lastMotif = -1;
  }

  async init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);

    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this._makeReverbBuffer(2.5, 2);
    const reverbGain = this.ctx.createGain();
    reverbGain.gain.value = 0.45;
    this.reverb.connect(reverbGain);
    reverbGain.connect(this.master);

    const delay = this.ctx.createDelay(1.2);
    delay.delayTime.value = 0.35;
    const delayFeedback = this.ctx.createGain();
    delayFeedback.gain.value = 0.35;
    this.delayGain = this.ctx.createGain();
    this.delayGain.gain.value = 0.25;
    delay.connect(delayFeedback);
    delayFeedback.connect(delay);
    delay.connect(this.delayGain);
    this.delayGain.connect(this.master);
    this._delayNode = delay;
  }

  /**
   * @param {number} holdMs
   * @param {number} tempoFactor
   * @param {number} pressCount
   * @param {number} comboStreak
   */
  playPress(holdMs, tempoFactor, pressCount, comboStreak) {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const perf = getPerf();
    const motifIdx = getMotifIndex(pressCount);
    const motif = MELODY_MOTIFS[motifIdx];
    const noteIdx = motif[this.noteIndex % motif.length];
    const pitchOffset = Math.floor(tempoFactor * 1.5) * 12;
    const freq = PENTATONIC[noteIdx] * Math.pow(2, pitchOffset / 12);

    const timbre = this._pickTimbre(tempoFactor, comboStreak);
    this._playAttack(freq, holdMs, tempoFactor, timbre);

    if (perf.audioLayers && tempoFactor > 0.35) {
      const arpInterval = tempoFactor > 0.7 ? 3 : 2;
      if (this.beatIndex % arpInterval === 0) {
        this._playArpeggio(tempoFactor, pressCount);
      }
    }

    if (this.beatIndex % 4 === 0) {
      this._playChordPad(tempoFactor);
    }

    if (perf.audioLayers && tempoFactor > 0.5 && this.beatIndex % 2 === 0) {
      this._playBass(tempoFactor, pressCount);
    }

    if (perf.audioLayers && comboStreak > 0 && comboStreak % 8 === 0) {
      this._playSparkle(tempoFactor);
    }

    if (motifIdx !== this._lastMotif) {
      this._playMotifShift(tempoFactor);
      this._lastMotif = motifIdx;
    }

    this.noteIndex++;
    this.beatIndex++;
    if (this.noteIndex % 4 === 0) this.chordIndex++;
  }

  /**
   * @param {number} tempoFactor
   * @param {number} comboStreak
   */
  _pickTimbre(tempoFactor, comboStreak) {
    if (comboStreak > 16) return 'bell';
    if (tempoFactor > 0.75) return 'square';
    if (tempoFactor > 0.45) return 'triangle';
    return 'sine';
  }

  /**
   * @param {number} freq
   * @param {number} holdMs
   * @param {number} tempoFactor
   * @param {string} timbre
   */
  _playAttack(freq, holdMs, tempoFactor, timbre) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const dur = 0.06 + Math.min(holdMs / 1000, 0.4) * 0.25 + (1 - tempoFactor) * 0.1;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = /** @type {OscillatorType} */ (timbre === 'bell' ? 'sine' : timbre);
    const startFreq = freq * (tempoFactor > 0.5 ? 2 : 1) * (timbre === 'bell' ? 2 : 1);
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);

    filter.type = timbre === 'bell' ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(600 + tempoFactor * 5000, t);
    filter.frequency.exponentialRampToValueAtTime(200, t + dur * 2);
    if (timbre === 'bell') filter.Q.value = 8;

    gain.gain.setValueAtTime(0.25 + tempoFactor * 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    gain.connect(this._delayNode);
    gain.connect(this.reverb);

    osc.start(t);
    osc.stop(t + dur + 0.1);
  }

  /**
   * @param {number} tempoFactor
   * @param {number} pressCount
   */
  _playArpeggio(tempoFactor, pressCount) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const arp = ARPEGGIO_MOTIFS[Math.floor(pressCount / 8) % ARPEGGIO_MOTIFS.length];
    const perf = getPerf();
    const len = perf.audioLayers ? arp.length : Math.min(2, arp.length);
    const step = 0.04 - tempoFactor * 0.015;

    for (let i = 0; i < len; i++) {
      const freq = PENTATONIC[arp[i]] * 2;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const st = t + i * step;
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.linearRampToValueAtTime(0.08 + tempoFactor * 0.06, st + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.15);
      osc.connect(gain);
      gain.connect(this._delayNode);
      gain.connect(this.reverb);
      osc.start(st);
      osc.stop(st + 0.2);
    }
  }

  /**
   * @param {number} tempoFactor
   * @param {number} pressCount
   */
  _playBass(tempoFactor, pressCount) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const bass = BASS_PATTERNS[Math.floor(pressCount / 12) % BASS_PATTERNS.length];
    const noteIdx = bass[this.beatIndex % bass.length];
    if (noteIdx < 0) return;

    const freq = PENTATONIC[noteIdx] * 0.5;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12 + tempoFactor * 0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.35);
  }

  /** @param {number} tempoFactor */
  _playChordPad(tempoFactor) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const chord = CHORD_PROGRESSION[this.chordIndex % CHORD_PROGRESSION.length];
    const baseOctave = tempoFactor > 0.7 ? 1.5 : 1;

    for (const noteIdx of chord) {
      const freq = PENTATONIC[noteIdx] * baseOctave * 0.5;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.035, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.0);
      osc.connect(gain);
      gain.connect(this.reverb);
      osc.start(t);
      osc.stop(t + 1.1);
    }
  }

  /**
   * @param {number} tempoFactor
   * @param {number} comboStreak
   */
  _playSparkle(tempoFactor) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const notes = [0, 2, 4, 3, 4];

    for (let i = 0; i < notes.length; i++) {
      const freq = PENTATONIC[notes[i]] * 4;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const st = t + i * 0.05;
      gain.gain.setValueAtTime(0.06, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.2);
      osc.connect(gain);
      gain.connect(this._delayNode);
      osc.start(st);
      osc.stop(st + 0.25);
    }
  }

  /** @param {number} tempoFactor */
  _playMotifShift(tempoFactor) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(130, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.4);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain);
    gain.connect(this.reverb);
    osc.start(t);
    osc.stop(t + 0.55);
  }

  /**
   * @param {number} duration
   * @param {number} decay
   */
  _makeReverbBuffer(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = rate * duration;
    const buffer = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buffer;
  }
}
