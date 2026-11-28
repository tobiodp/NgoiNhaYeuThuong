import { LOFI_TRACK_IDS } from './constants.js';

const CHORD_PROGRESSIONS = Object.freeze({
  [LOFI_TRACK_IDS.LOFI_RAIN]: [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [130.81, 164.81, 196.0, 246.94]  // Cmaj7
  ],
  [LOFI_TRACK_IDS.LOFI_CAFE]: [
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [146.83, 220.0, 261.63, 329.63], // D9sus
    [196.0, 246.94, 293.66, 369.99], // Gmaj7
    [130.81, 164.81, 246.94, 293.66] // Cmaj9
  ]
});

function createNoiseBuffer(ctx, durationSec = 3) {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * durationSec;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;

  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    data[i] = (lastOut + 0.04 * white) / 1.04;
    lastOut = data[i];
    data[i] *= 2.4;
  }
  return buffer;
}

export class LofiEngine {
  constructor() {
    this.ctx = null;
    this.musicMaster = null;
    this.rainMaster = null;
    this.oceanMaster = null;
    this.rainSource = null;
    this.oceanSource = null;
    this.oceanLfo = null;
    this.stepTimer = null;
    this.playing = false;
    this.trackId = LOFI_TRACK_IDS.LOFI_RAIN;
    this.musicVol = 0.6;
    this.rainVol = 0.35;
    this.stepIndex = 0;
  }

  _ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.musicMaster = this.ctx.createGain();
    this.musicMaster.gain.value = this.musicVol;
    const warmFilter = this.ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 1150;
    warmFilter.Q.value = 0.7;
    this.musicMaster.connect(warmFilter);
    warmFilter.connect(this.ctx.destination);

    this.rainMaster = this.ctx.createGain();
    this.rainMaster.gain.value = 0;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 900;
    rainFilter.Q.value = 0.5;
    this.rainMaster.connect(rainFilter);
    rainFilter.connect(this.ctx.destination);

    this.oceanMaster = this.ctx.createGain();
    this.oceanMaster.gain.value = 0;
    const oceanFilter = this.ctx.createBiquadFilter();
    oceanFilter.type = 'lowpass';
    oceanFilter.frequency.value = 520;
    this.oceanMaster.connect(oceanFilter);
    oceanFilter.connect(this.ctx.destination);
  }

  _startAmbientLayers() {
    const buffer = createNoiseBuffer(this.ctx, 4);

    if (!this.rainSource) {
      this.rainSource = this.ctx.createBufferSource();
      this.rainSource.buffer = buffer;
      this.rainSource.loop = true;
      this.rainSource.connect(this.rainMaster);
      this.rainSource.start();
    }

    if (!this.oceanSource) {
      this.oceanSource = this.ctx.createBufferSource();
      this.oceanSource.buffer = buffer;
      this.oceanSource.loop = true;

      const waveGain = this.ctx.createGain();
      waveGain.gain.value = 0.45;
      this.oceanLfo = this.ctx.createOscillator();
      this.oceanLfo.frequency.value = 0.11;
      const lfoDepth = this.ctx.createGain();
      lfoDepth.gain.value = 0.38;
      this.oceanLfo.connect(lfoDepth);
      lfoDepth.connect(waveGain.gain);

      this.oceanSource.connect(waveGain);
      waveGain.connect(this.oceanMaster);
      this.oceanLfo.start();
      this.oceanSource.start();
    }
  }

  _playChord(frequencies, durationSec) {
    const now = this.ctx.currentTime;
    for (const freq of frequencies) {
      const osc = this.ctx.createOscillator();
      const subOsc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(freq * 1.002, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc.connect(gain);
      subOsc.connect(gain);
      gain.connect(this.musicMaster);

      osc.start(now);
      subOsc.start(now);
      osc.stop(now + durationSec + 0.05);
      subOsc.stop(now + durationSec + 0.05);
    }
  }

  _playSoftPulse(isAccent) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isAccent ? 98 : 68, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.14);

    gain.gain.setValueAtTime(isAccent ? 0.09 : 0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.musicMaster);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  _tick() {
    if (!this.playing) return;
    const chords = CHORD_PROGRESSIONS[this.trackId];
    if (chords) {
      if (this.stepIndex % 4 === 0) {
        const chordIdx = Math.floor(this.stepIndex / 4) % chords.length;
        this._playChord(chords[chordIdx], 3.1);
      }
      this._playSoftPulse(this.stepIndex % 2 === 0);
    }
    this.stepIndex += 1;
  }

  _applyMixLevels() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const isOcean = this.trackId === LOFI_TRACK_IDS.OCEAN_CALM;
    const isPureRain = this.trackId === LOFI_TRACK_IDS.RAIN_WINDOW;

    const musicTarget = this.playing && !isOcean && !isPureRain ? this.musicVol : 0;
    const oceanTarget = this.playing && isOcean ? this.musicVol * 0.85 : 0;
    const rainTarget = this.playing
      ? (isPureRain ? Math.max(this.musicVol, this.rainVol) * 0.75 : this.rainVol * 0.45)
      : 0;

    this.musicMaster.gain.setTargetAtTime(musicTarget, now, 0.12);
    this.oceanMaster.gain.setTargetAtTime(oceanTarget, now, 0.25);
    this.rainMaster.gain.setTargetAtTime(rainTarget, now, 0.2);
  }

  async start(trackId = this.trackId) {
    this.trackId = trackId;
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

    this._startAmbientLayers();
    this.playing = true;
    this.stepIndex = 0;
    this._applyMixLevels();

    clearInterval(this.stepTimer);
    this._tick();
    this.stepTimer = setInterval(() => this._tick(), 820);
    return { started: true, state: this.ctx.state };
  }

  stop() {
    this.playing = false;
    clearInterval(this.stepTimer);
    this.stepTimer = null;
    this._applyMixLevels();
  }

  setTrack(trackId) {
    this.trackId = trackId;
    this.stepIndex = 0;
    if (this.playing) {
      this._applyMixLevels();
      this._tick();
    }
  }

  setMusicVolume(value) {
    this.musicVol = Math.max(0, Math.min(1, value));
    this._applyMixLevels();
  }

  setRainVolume(value) {
    this.rainVol = Math.max(0, Math.min(1, value));
    this._applyMixLevels();
  }

  isPlaying() {
    return this.playing;
  }
}
