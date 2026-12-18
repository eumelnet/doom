// Local Web Audio instruments for the engine's MUS sequencer.
export class CacheStorage {}

export class Soundfont {
  constructor(context, config) {
    this.context = context;
    this.config = config;
    this.output = { setVolume: value => { this.volume = value / 127; } };
    this.output.setVolume(config.volume);
  }

  start({ note, time, velocity, duration }) {
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const drum = this instanceof DrumMachine;
    const instrument = this.config.instrument || '';
    osc.type = /guitar|brass/.test(instrument) ? 'sawtooth' : 'triangle';
    osc.frequency.value = 440 * 2 ** ((Number(note) - 69) / 12);
    if (drum) {
      osc.frequency.setValueAtTime(note < 37 ? 155 : 850, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.08);
    }
    const end = time + (drum ? 0.08 : Math.max(0.03, duration || 0.25));
    const peak = this.volume * velocity / 127 * 0.09;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.004);
    gain.gain.linearRampToValueAtTime(drum ? 0 : peak * 0.6, end);
    gain.gain.linearRampToValueAtTime(0, end + 0.035);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(end + 0.04);
  }
}

export class DrumMachine extends Soundfont {}
