const BPM = 86;
const STEP = 60 / BPM / 4;
const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

/** Four bars of soft seventh chords, with a bass note under each. */
const CHORDS = [
  { bass: 38, notes: [57, 60, 64, 65] },
  { bass: 43, notes: [55, 59, 62, 65] },
  { bass: 36, notes: [55, 59, 60, 64] },
  { bass: 45, notes: [55, 60, 61, 64] },
];
const KICK = [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0];
const SNARE = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0.25];
const HAT = [0.7, 0, 0.5, 0.2, 0.7, 0, 0.5, 0, 0.7, 0.2, 0.5, 0, 0.7, 0, 0.5, 0.35];
const LEAD = [72, 0, 0, 69, 0, 0, 67, 0, 0, 0, 65, 0, 0, 0, 0, 0];
const CHIME = [72, 74, 76, 79, 81, 84, 86, 88];

const KEY = "skate-park:audio";

/** Every sound is synthesized. Nothing plays until `unlock` runs inside a user gesture. */
export class Sound {
  soundOn = true;
  beatOn = true;
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private music!: GainNode;
  private noise!: AudioBuffer;
  private roll!: { gain: GainNode; filter: BiquadFilterNode };
  private rail!: { gain: GainNode; tone: OscillatorNode };
  private step = 0;
  private nextTime = 0;
  private kicks: number[] = [];

  constructor() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as { sound?: boolean; beat?: boolean };
      this.soundOn = saved.sound ?? true;
      this.beatOn = saved.beat ?? true;
    } catch {
      // Defaults stand when storage is blocked or damaged.
    }
  }

  unlock(): void {
    if (!this.ctx) {
      try {
        this.build(new AudioContext());
      } catch {
        return;
      }
    }
    void this.ctx?.resume();
  }

  toggleSound(): void {
    this.soundOn = !this.soundOn;
    this.apply();
  }

  toggleBeat(): void {
    this.beatOn = !this.beatOn;
    this.apply();
  }

  /** Silences the game while paused without changing the player's settings. */
  suspend(paused: boolean): void {
    if (!this.ctx) return;
    void (paused ? this.ctx.suspend() : this.ctx.resume());
  }

  /** 1 on each kick, falling to 0. Follows the real beat, or a silent clock before audio starts. */
  pulse(time: number): number {
    if (!this.ctx || this.ctx.state !== "running") return Math.max(0, 1 - ((time * BPM) / 60 / 2 % 1) * 3.5);
    const now = this.ctx.currentTime;
    while (this.kicks.length > 1 && this.kicks[1] <= now) this.kicks.shift();
    const since = now - (this.kicks[0] ?? -1);
    return since < 0 ? 0 : Math.max(0, 1 - since * 3.6);
  }

  update(state: { speed: number; rolling: boolean; sliding: boolean; grinding: boolean }): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const pace = Math.min(1, state.speed / 13);
    this.roll.gain.gain.setTargetAtTime(state.rolling ? pace * 0.2 + (state.sliding ? 0.16 : 0) : 0, now, 0.04);
    this.roll.filter.frequency.setTargetAtTime(state.sliding ? 1500 : 170 + pace * 620, now, 0.05);
    this.rail.gain.gain.setTargetAtTime(state.grinding ? 0.32 : 0, now, state.grinding ? 0.01 : 0.03);
    this.rail.tone.frequency.setTargetAtTime(310 + pace * 160, now, 0.05);
    this.schedule();
  }

  pop(power: number): void {
    this.hit(1900, 0.5, 0.05 + power * 0.02, 0.9);
    this.thump(230, 90, 0.09, 0.5);
  }

  land(impact: number): void {
    const force = Math.min(1, impact / 9);
    this.hit(750, 0.25 + force * 0.4, 0.09, 0.8);
    this.thump(130, 48, 0.14, 0.35 + force * 0.4);
  }

  push(): void {
    this.hit(420, 0.13, 0.12, 0.6);
  }

  flip(): void {
    this.hit(3200, 0.12, 0.13, 0.7);
  }

  lock(): void {
    for (const [f, g] of [[1240, 0.16], [2110, 0.1], [3370, 0.06]]) this.tone(f, g, 0.35, "sine");
    this.hit(4200, 0.35, 0.06, 1.2);
  }

  /** Trick chime climbs as the multiplier grows. */
  chime(multiplier: number): void {
    const i = Math.min(CHIME.length - 1, Math.max(0, multiplier - 1));
    this.tone(midi(CHIME[i]), 0.13, 0.28, "triangle");
    this.tone(midi(CHIME[i] + 7), 0.07, 0.34, "sine", 0.05);
  }

  collect(): void {
    [76, 81, 85, 88].forEach((n, i) => this.tone(midi(n), 0.13, 0.4, "triangle", i * 0.06));
  }

  bank(): void {
    [67, 72, 76, 79, 84].forEach((n, i) => this.tone(midi(n), 0.11, 0.45, "triangle", i * 0.055));
  }

  bail(): void {
    this.hit(380, 0.8, 0.28, 0.6);
    this.thump(120, 36, 0.35, 0.8);
    this.hit(2300, 0.2, 0.5, 2);
  }

  tick(): void {
    this.tone(990, 0.08, 0.07, "square");
  }

  private apply(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify({ sound: this.soundOn, beat: this.beatOn }));
    } catch {
      // The switch still works for this visit.
    }
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(this.soundOn ? 0.8 : 0, this.ctx.currentTime, 0.02);
    this.music.gain.setTargetAtTime(this.beatOn ? 0.5 : 0, this.ctx.currentTime, 0.05);
  }

  private build(ctx: AudioContext): void {
    this.ctx = ctx;
    this.master = new GainNode(ctx, { gain: this.soundOn ? 0.8 : 0 });
    const limiter = new DynamicsCompressorNode(ctx, { threshold: -12, ratio: 6 });
    this.master.connect(limiter).connect(ctx.destination);
    this.music = new GainNode(ctx, { gain: this.beatOn ? 0.5 : 0 });
    this.music.connect(new BiquadFilterNode(ctx, { type: "lowpass", frequency: 5200 })).connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    const loop = () => {
      const source = new AudioBufferSourceNode(ctx, { buffer: this.noise, loop: true });
      source.start();
      return source;
    };
    const rollFilter = new BiquadFilterNode(ctx, { type: "bandpass", frequency: 200, Q: 0.7 });
    const rollGain = new GainNode(ctx, { gain: 0 });
    loop().connect(rollFilter).connect(rollGain).connect(this.master);
    this.roll = { gain: rollGain, filter: rollFilter };

    const railGain = new GainNode(ctx, { gain: 0 });
    for (const [frequency, Q, gain] of [[1450, 9, 1.1], [2700, 14, 0.9], [4600, 10, 0.55]]) {
      loop()
        .connect(new BiquadFilterNode(ctx, { type: "bandpass", frequency, Q }))
        .connect(new GainNode(ctx, { gain }))
        .connect(railGain);
    }
    const tone = new OscillatorNode(ctx, { type: "sawtooth", frequency: 340 });
    tone.connect(new BiquadFilterNode(ctx, { type: "bandpass", frequency: 1900, Q: 3 })).connect(new GainNode(ctx, { gain: 0.09 })).connect(railGain);
    tone.start();
    railGain.connect(this.master);
    this.rail = { gain: railGain, tone };

    // Vinyl crackle under the beat.
    const crackle = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const c = crackle.getChannelData(0);
    for (let i = 0; i < c.length; i++) c[i] = Math.random() < 0.0004 ? (Math.random() - 0.5) * 1.4 : (Math.random() - 0.5) * 0.012;
    const vinyl = new AudioBufferSourceNode(ctx, { buffer: crackle, loop: true });
    vinyl.connect(new GainNode(ctx, { gain: 0.35 })).connect(this.music);
    vinyl.start();
    this.nextTime = ctx.currentTime + 0.12;
  }

  private schedule(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.nextTime < now - 0.3) this.nextTime = now + 0.05;
    while (this.nextTime < now + 0.16) {
      this.playStep(this.step, this.nextTime + (this.step % 2 ? STEP * 0.24 : 0));
      this.step = (this.step + 1) % 64;
      this.nextTime += STEP;
    }
  }

  private playStep(step: number, t: number): void {
    const s = step % 16;
    const chord = CHORDS[Math.floor(step / 16)];
    const out = this.music;
    if (KICK[s]) {
      this.thump(125, 42, 0.2, 0.95, t, out);
      this.kicks.push(t);
    }
    if (SNARE[s]) this.hit(1500, SNARE[s] * 0.5, 0.15, 0.5, t, out);
    if (HAT[s]) this.hit(8200, HAT[s] * 0.14, 0.035, 0.8, t, out);
    if (s === 0 || s === 7) for (const n of chord.notes) this.keys(midi(n), s ? 0.035 : 0.06, s ? 0.7 : 1.3, t);
    if (s === 0 || s === 10) this.tone(midi(chord.bass), 0.32, 0.5, "sine", 0, t, out);
    const lead = LEAD[(s + Math.floor(step / 16) * 3) % 16];
    if (lead && step >= 32) this.keys(midi(lead), 0.045, 0.6, t);
  }

  /** Electric piano: a soft triangle with a quick bell on top. */
  private keys(frequency: number, gain: number, length: number, t: number): void {
    this.tone(frequency, gain, length, "triangle", 0, t, this.music);
    this.tone(frequency * 4, gain * 0.16, length * 0.25, "sine", 0, t, this.music);
  }

  private tone(frequency: number, gain: number, length: number, type: OscillatorType, delay = 0, at?: number, out: AudioNode = this.master): void {
    if (!this.ctx) return;
    const t = (at ?? this.ctx.currentTime) + delay;
    const o = new OscillatorNode(this.ctx, { type, frequency });
    const g = new GainNode(this.ctx, { gain: 0 });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, t + length);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + length + 0.02);
  }

  private thump(from: number, to: number, length: number, gain: number, at?: number, out: AudioNode = this.master): void {
    if (!this.ctx) return;
    const t = at ?? this.ctx.currentTime;
    const o = new OscillatorNode(this.ctx, { type: "sine", frequency: from });
    const g = new GainNode(this.ctx, { gain });
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length * 0.6);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + length);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + length + 0.02);
  }

  private hit(frequency: number, gain: number, length: number, Q: number, at?: number, out: AudioNode = this.master): void {
    if (!this.ctx) return;
    const t = at ?? this.ctx.currentTime;
    const source = new AudioBufferSourceNode(this.ctx, { buffer: this.noise });
    const g = new GainNode(this.ctx, { gain });
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + length);
    source.connect(new BiquadFilterNode(this.ctx, { type: "bandpass", frequency, Q })).connect(g).connect(out);
    source.start(t, Math.random() * 1.5);
    source.stop(t + length + 0.02);
  }
}
