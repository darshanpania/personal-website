// One plucked string (Karplus-Strong), tuned to a pentatonic scale from left
// to right. Silent until the visitor turns it on, and the audio context is
// only made then.
const SCALE = [1, 1.125, 1.25, 1.5, 1.6875, 2, 2.25, 2.5, 3];
const LOWEST = 146.83; // D3

export class StringSound {
  on = false;
  private context: AudioContext | null = null;

  toggle() {
    this.on = !this.on;
    if (this.on) {
      this.context ??= new AudioContext();
      void this.context.resume();
    }
    return this.on;
  }

  /** `across` is 0 at the left edge and 1 at the right, `force` in pixels. */
  play(across: number, force: number) {
    const context = this.context;
    if (!this.on || !context) return;
    const note = SCALE[Math.max(0, Math.min(SCALE.length - 1, Math.floor(across * SCALE.length)))];
    const rate = context.sampleRate;
    const period = Math.round(rate / (LOWEST * note));
    const length = Math.round(rate * 1.6);
    const buffer = context.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] =
        i < period
          ? (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / period)
          : 0.4975 * (data[i - period] + data[i - period + 1]);
    }
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = Math.min(0.5, Math.abs(force) / 130);
    source.connect(gain).connect(context.destination);
    source.start();
  }
}
