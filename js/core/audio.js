// ペンタトニック（C major）: C4 D4 E4 G4 A4
const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0];
const CHORD_PROGRESSION = [
  [0, 2, 4],
  [1, 3, 4],
  [2, 4, 0],
  [3, 0, 2],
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
    this.pitchShift = 0;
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
    this._delayInput = delay;
  }

  /**
   * @param {number} holdMs
   * @param {number} tempoFactor 0=slow, 1=fast
   */
  playPress(holdMs, tempoFactor) {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const pitchOffset = tempoFactor * 12;
    const note = PENTATONIC[this.noteIndex % PENTATONIC.length];
    const freq = note * Math.pow(2, pitchOffset / 12);

    this._playAttack(freq, holdMs, tempoFactor);
    this._playChordPad(tempoFactor);

    this.noteIndex++;
    if (this.noteIndex % 4 === 0) this.chordIndex++;
  }

  /**
   * @param {number} freq
   * @param {number} holdMs
   * @param {number} tempoFactor
   */
  _playAttack(freq, holdMs, tempoFactor) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const dur = 0.08 + Math.min(holdMs / 1000, 0.4) * 0.3;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = tempoFactor > 0.6 ? 'square' : 'sine';
    osc.frequency.setValueAtTime(freq * (tempoFactor > 0.5 ? 2 : 1), t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800 + tempoFactor * 4000, t);
    filter.frequency.exponentialRampToValueAtTime(200, t + dur * 2);

    gain.gain.setValueAtTime(0.3 + tempoFactor * 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    gain.connect(this._delayNode);
    gain.connect(this.reverb);

    osc.start(t);
    osc.stop(t + dur + 0.1);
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
      gain.gain.setValueAtTime(0.04, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      osc.connect(gain);
      gain.connect(this.reverb);
      osc.start(t);
      osc.stop(t + 1.3);
    }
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
