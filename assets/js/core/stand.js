// A model of the stand: twelve lamps, eight switches that break a circuit, four buttons and the frames on two buses.
// Identifiers, lengths and contents of the frames were read from photos and films of the real stand. How often a frame is
// sent and the meaning of the five bytes in 1020C040 are chosen for this page.

/** Lamps: name, function, place. */
export const LAMPS = [["L1", "turn", "front left"], ["L2", "turn", "front right"], ["L3", "turn", "rear left"], ["L4", "turn", "rear right"], ["L5", "position", "front left"], ["L6", "position", "front right"], ["L7", "position", "rear left"], ["L8", "position", "rear right"],
  ["L9", "dipped", "front left"], ["L10", "dipped", "front right"], ["L11", "stop", "rear left"], ["L12", "stop", "rear right"]].map(([name, kind, at]) => ({ name, kind, at }));
export const ROCKERS = ["L1", "L2", "L3", "L4", "L9", "L10", "L11", "L12"]; // rocker 1 breaks the circuit of L1, and so on
export const BUTTONS = ["turn", "position", "dipped", "stop"];
export const BLINK = 1.53, DUTY = .46; // measured on a film of the real lamps

const zeros = (n) => () => new Array(n).fill(0);
export const BUSES = [
  { name: "HS GMLAN", port: "can0", rate: 500000, frames: [
    { id: "0F1", every: .1, data: (n) => [0x81 | (n % 4) << 4 | (3 - (n % 4)) << 2, 0, 0, 0x40], about: "brake" },
    { id: "1E1", every: .3, data: (n) => [0, -(n % 4) & 0xff, 4 | n % 4, 0], about: "wheel" },
    { id: "1F3", every: .2, data: (n) => [(n % 4) << 6, (n % 4) << 6, 0], about: "counter" },
    { id: "3C9", every: 1, data: () => [7, 6, 0, 0, 0, 0, 0, 0], about: "unknown" },
    { id: "451", every: .2, data: zeros(6), about: "unknown" }] },
  { name: "LS GMLAN", port: "can1", rate: 33333, frames: [
    { id: "1020C040", every: .25, data: (n, s) => s.lampBytes(), about: "lamps" },
    { id: "10210040", every: 1, data: zeros(8), about: "speed" },
    { id: "10220040", every: 1, data: zeros(8), about: "yaw" },
    { id: "1022E040", every: 1, data: zeros(8), about: "wheels" },
    { id: "10248040", every: 1.5, data: zeros(7), about: "battery" },
    { id: "10264040", every: 1, data: zeros(5), about: "warning" },
    { id: "102CA040", every: 1, data: zeros(8), about: "engine" },
    { id: "102CC040", every: 1, data: zeros(8), about: "engine" },
    { id: "106B8040", every: 1, data: zeros(8), about: "ground" }] },
];

export class Stand {
  constructor() {
    this.time = 0;
    this.on = new Set();
    this.broken = new Set();
    this.sent = BUSES.map((b) => b.frames.map((f, i) => ({ count: 0, next: i * .03, data: f.data(0, this) })));
  }

  press(kind) {
    if (this.on.delete(kind)) return;
    this.on.add(kind);
    if (kind === "turn") this.start = this.time;
    this.sent[1][0].next = 0; // the module reports a change at once
  }

  rock(lamp) { if (!this.broken.delete(lamp)) this.broken.add(lamp); this.sent[1][0].next = 0; }

  /** True in the lit part of the blinking. */
  get flash() { return this.on.has("turn") && ((this.time - this.start) * BLINK) % 1 < DUTY; }

  /** Is a lamp alight? A broken circuit keeps it dark, whatever the module wants. */
  lit(name) {
    const lamp = LAMPS.find((l) => l.name === name);
    return !this.broken.has(name) && (lamp.kind === "turn" ? this.flash : this.on.has(lamp.kind));
  }

  /** The module only sees a broken lamp while it wants the lamp to shine. */
  faults() { return ROCKERS.filter((name) => this.broken.has(name) && this.on.has(LAMPS.find((l) => l.name === name).kind)); }

  /** 1020C040: what is switched on, which lamps draw no current. All zeros, as on the photos, while everything is off. */
  lampBytes() {
    const mask = (list, all) => list.reduce((v, x) => v | 1 << all.indexOf(x), 0);
    return [mask([...this.on], BUTTONS), mask(this.faults(), ROCKERS), 0, 0, 0];
  }

  /** Moves on and returns the frames that were sent in between: [bus, number of the frame]. */
  step(dt) {
    this.time += dt;
    const out = [];
    this.sent.forEach((bus, b) => bus.forEach((s, i) => {
      if (this.time < s.next) return;
      const f = BUSES[b].frames[i], data = f.data(++s.count, this);
      s.data = data;
      s.next = this.time + f.every;
      out.push([b, i]);
    }));
    return out;
  }
}
