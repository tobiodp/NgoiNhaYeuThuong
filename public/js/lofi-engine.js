import { LOFI_TRACK_IDS } from './constants.js';

/**
 * Musical compositions for the 4 pure-instrumental tracks (zero rain/ocean noise):
 * - warm_piano: Warm felt/electric piano chords + gentle upper-register melody
 * - music_box: Delicate crystalline Ghibli-style music box arpeggios
 * - kalimba: Warm wooden thumb-piano pentatonic plucks
 * - acoustic_cafe: Strummed acoustic guitar chords + mellow Rhodes melody & soft bass pulse
 */
const TRACK_CONFIGS = Object.freeze({
  [LOFI_TRACK_IDS.WARM_PIANO]: {
    stepMs: 420,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94]  // Cmaj7
    ],
    basses: [87.31, 82.41, 73.42, 65.41],
    melody: [
      523.25, 0, 659.25, 587.33, 523.25, 0, 440.0, 0,
      493.88, 0, 587.33, 523.25, 392.0, 0, 493.88, 0,
      440.0, 0, 523.25, 440.0, 392.0, 0, 349.23, 0,
      392.0, 0, 493.88, 523.25, 440.0, 0, 392.0, 0
    ]
  },
  [LOFI_TRACK_IDS.MUSIC_BOX]: {
    stepMs: 380,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [246.94, 293.66, 392.0, 493.88], // G/B
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [196.0, 261.63, 293.66, 349.23]  // G7sus4
    ],
    melody: [
      523.25, 659.25, 783.99, 659.25, 987.77, 783.99, 659.25, 0,
      493.88, 587.33, 783.99, 587.33, 880.0, 783.99, 587.33, 0,
      440.0, 523.25, 659.25, 783.99, 659.25, 523.25, 440.0, 0,
      349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 0,
      293.66, 349.23, 440.0, 523.25, 587.33, 523.25, 440.0, 0,
      392.0, 523.25, 587.33, 659.25, 587.33, 493.88, 392.0, 0
    ]
  },
  [LOFI_TRACK_IDS.KALIMBA]: {
    stepMs: 340,
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [146.83, 185.0, 220.0, 246.94]   // D6
    ],
    pattern: [
      392.0, 587.33, 493.88, 739.99, 587.33, 493.88, 659.25, 493.88,
      329.63, 493.88, 392.0, 587.33, 493.88, 392.0, 587.33, 392.0,
      261.63, 392.0, 329.63, 493.88, 392.0, 329.63, 493.88, 329.63,
      293.66, 440.0, 369.99, 587.33, 440.0, 369.99, 493.88, 440.0
    ]
  },
  [LOFI_TRACK_IDS.ACOUSTIC_CAFE]: {
    stepMs: 390,
    chords: [
      [220.0, 261.63, 329.63, 493.88], // Am9
      [146.83, 220.0, 261.63, 329.63], // D9sus
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [130.81, 164.81, 246.94, 293.66] // Cmaj9
    ],
    basses: [110.0, 73.42, 98.0, 65.41],
    melody: [
      523.25, 0, 493.88, 440.0, 0, 392.0, 440.0, 0,
      587.33, 0, 523.25, 440.0, 0, 329.63, 392.0, 0,
      493.88, 0, 587.33, 493.88, 0, 392.0, 440.0, 0,
      493.88, 0, 523.25, 493.88, 0, 392.0, 329.63, 0
    ]
  }
});

export class LofiEngine {
  constructor() {
    this.ctx = null;
    this.musicMaster = null;
    this.stepTimer = null;
    this.playing = false;
    this.trackId = LOFI_TRACK_IDS.WARM_PIANO;
    this.musicVol = 0.6;
    this.stepIndex = 0;
  }

  _ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.musicMaster = this.ctx.createGain();
    this.musicMaster.gain.value = this.musicVol;

    const warmToneFilter = this.ctx.createBiquadFilter();
    warmToneFilter.type = 'lowpass';
    warmToneFilter.frequency.value = 2400;
    warmToneFilter.Q.value = 0.5;
    this.musicMaster.connect(warmToneFilter);

    // Dry bus
    warmToneFilter.connect(this.ctx.destination);

    // Gentle room echo tail for cozy warmth
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.29;
    const echoFilter = this.ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 1200;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.24;
    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.28;

    warmToneFilter.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(feedback);
    feedback.connect(delay);
    echoFilter.connect(wetGain);
    wetGain.connect(this.ctx.destination);
  }

  _playPianoVoice(freq, startTime, durationSec, peakGain = 0.06) {
    const body = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    const env = this.ctx.createGain();

    body.type = 'triangle';
    body.frequency.setValueAtTime(freq, startTime);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startTime);
    overtoneGain.gain.setValueAtTime(0.22, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.01, startTime + Math.min(0.45, durationSec * 0.5));

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec);

    body.connect(env);
    overtone.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.musicMaster);

    body.start(startTime);
    overtone.start(startTime);
    body.stop(startTime + durationSec + 0.05);
    overtone.stop(startTime + durationSec + 0.05);
  }

  _playMusicBoxNote(freq, startTime, durationSec = 1.65, peakGain = 0.085) {
    const bell = this.ctx.createOscillator();
    const chime = this.ctx.createOscillator();
    const chimeGain = this.ctx.createGain();
    const env = this.ctx.createGain();

    bell.type = 'sine';
    bell.frequency.setValueAtTime(freq, startTime);

    chime.type = 'sine';
    chime.frequency.setValueAtTime(freq * 3, startTime);
    chimeGain.gain.setValueAtTime(0.16, startTime);
    chimeGain.gain.exponentialRampToValueAtTime(0.004, startTime + 0.24);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec);

    bell.connect(env);
    chime.connect(chimeGain);
    chimeGain.connect(env);
    env.connect(this.musicMaster);

    bell.start(startTime);
    chime.start(startTime);
    bell.stop(startTime + durationSec + 0.05);
    chime.stop(startTime + durationSec + 0.05);
  }

  _playKalimbaPluck(freq, startTime, durationSec = 1.2, peakGain = 0.095) {
    const tine = this.ctx.createOscillator();
    const wood = this.ctx.createOscillator();
    const woodGain = this.ctx.createGain();
    const env = this.ctx.createGain();

    tine.type = 'sine';
    tine.frequency.setValueAtTime(freq, startTime);

    wood.type = 'triangle';
    wood.frequency.setValueAtTime(freq * 2, startTime);
    woodGain.gain.setValueAtTime(0.32, startTime);
    woodGain.gain.exponentialRampToValueAtTime(0.005, startTime + 0.055);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec);

    tine.connect(env);
    wood.connect(woodGain);
    woodGain.connect(env);
    env.connect(this.musicMaster);

    tine.start(startTime);
    wood.start(startTime);
    tine.stop(startTime + durationSec + 0.05);
    wood.stop(startTime + durationSec + 0.05);
  }

  _playGuitarStrum(frequencies, startTime, durationSec = 2.2) {
    frequencies.forEach((freq, idx) => {
      const noteStart = startTime + idx * 0.024;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, noteStart);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, noteStart);
      filter.frequency.exponentialRampToValueAtTime(520, noteStart + durationSec * 0.7);

      env.gain.setValueAtTime(0.0001, noteStart);
      env.gain.linearRampToValueAtTime(0.052, noteStart + 0.016);
      env.gain.exponentialRampToValueAtTime(0.0008, noteStart + durationSec);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.musicMaster);

      osc.start(noteStart);
      osc.stop(noteStart + durationSec + 0.06);
    });
  }

  _playWarmBass(freq, startTime, durationSec = 1.6, peakGain = 0.065) {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.03);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + durationSec);

    osc.connect(env);
    env.connect(this.musicMaster);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.05);
  }

  _playSoftWoodTap(startTime, isAccent) {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isAccent ? 102 : 76, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.09);

    env.gain.setValueAtTime(isAccent ? 0.048 : 0.024, startTime);
    env.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.11);

    osc.connect(env);
    env.connect(this.musicMaster);
    osc.start(startTime);
    osc.stop(startTime + 0.13);
  }

  _tick() {
    if (!this.playing) return;
    const config = TRACK_CONFIGS[this.trackId] || TRACK_CONFIGS[LOFI_TRACK_IDS.WARM_PIANO];
    const now = this.ctx.currentTime;
    const step = this.stepIndex;

    if (this.trackId === LOFI_TRACK_IDS.WARM_PIANO) {
      if (step % 8 === 0) {
        const chordIdx = Math.floor(step / 8) % config.chords.length;
        config.chords[chordIdx].forEach((freq) => this._playPianoVoice(freq, now, 3.1, 0.042));
        this._playWarmBass(config.basses[chordIdx], now, 2.8, 0.06);
      }
      const melFreq = config.melody[step % config.melody.length];
      if (melFreq) {
        this._playPianoVoice(melFreq, now, 1.5, 0.068);
      }
    } else if (this.trackId === LOFI_TRACK_IDS.MUSIC_BOX) {
      if (step % 8 === 0) {
        const chordIdx = Math.floor(step / 8) % config.chords.length;
        this._playWarmBass(config.chords[chordIdx][0] * 0.5, now, 2.6, 0.04);
        this._playPianoVoice(config.chords[chordIdx][0], now, 2.5, 0.028);
      }
      const noteFreq = config.melody[step % config.melody.length];
      if (noteFreq) {
        this._playMusicBoxNote(noteFreq, now, 1.7, 0.075);
      }
    } else if (this.trackId === LOFI_TRACK_IDS.KALIMBA) {
      if (step % 8 === 0) {
        const chordIdx = Math.floor(step / 8) % config.chords.length;
        this._playWarmBass(config.chords[chordIdx][0] * 0.5, now, 2.4, 0.048);
      }
      const noteFreq = config.pattern[step % config.pattern.length];
      if (noteFreq) {
        this._playKalimbaPluck(noteFreq, now, 1.25, 0.088);
      }
    } else {
      // Acoustic Cafe: warm guitar chord strum + Rhodes lead + soft wood pulse
      if (step % 8 === 0) {
        const chordIdx = Math.floor(step / 8) % config.chords.length;
        this._playGuitarStrum(config.chords[chordIdx], now, 2.6);
        this._playWarmBass(config.basses[chordIdx], now, 2.4, 0.055);
      }
      const leadFreq = config.melody[step % config.melody.length];
      if (leadFreq) {
        this._playPianoVoice(leadFreq, now, 1.35, 0.052);
      }
      if (step % 2 === 0) {
        this._playSoftWoodTap(now, step % 4 === 0);
      }
    }

    this.stepIndex += 1;
  }

  _scheduleSteps() {
    clearInterval(this.stepTimer);
    const config = TRACK_CONFIGS[this.trackId] || TRACK_CONFIGS[LOFI_TRACK_IDS.WARM_PIANO];
    this._tick();
    this.stepTimer = setInterval(() => this._tick(), config.stepMs);
  }

  _applyMixLevels() {
    if (!this.ctx || !this.musicMaster) return;
    const now = this.ctx.currentTime;
    this.musicMaster.gain.setTargetAtTime(this.playing ? this.musicVol : 0, now, 0.12);
  }

  async start(trackId = this.trackId) {
    this.trackId = TRACK_CONFIGS[trackId] ? trackId : LOFI_TRACK_IDS.WARM_PIANO;
    this._ensureContext();
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {}
    }

    if (this.ctx.state !== 'running') {
      this.playing = false;
      return { started: false, state: this.ctx.state };
    }

    this.playing = true;
    this.stepIndex = 0;
    this._applyMixLevels();
    this._scheduleSteps();
    return { started: true, state: this.ctx.state };
  }

  stop() {
    this.playing = false;
    clearInterval(this.stepTimer);
    this.stepTimer = null;
    this._applyMixLevels();
  }

  setTrack(trackId) {
    this.trackId = TRACK_CONFIGS[trackId] ? trackId : LOFI_TRACK_IDS.WARM_PIANO;
    this.stepIndex = 0;
    if (this.playing) {
      this._applyMixLevels();
      this._scheduleSteps();
    }
  }

  setMusicVolume(value) {
    this.musicVol = Math.max(0, Math.min(1, value));
    this._applyMixLevels();
  }

  isPlaying() {
    return this.playing;
  }
}
