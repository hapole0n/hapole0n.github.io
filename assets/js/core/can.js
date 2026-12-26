// CAN 2.0 data frames as rows of bits. 0 is dominant, 1 is recessive.

export const toBits = (value, width) => Array.from({ length: width }, (_, i) => Math.floor(value / 2 ** (width - 1 - i)) % 2);
export const fromBits = (bits) => bits.reduce((v, b) => v * 2 + b, 0);

/** Checksum of CAN 2.0, polynomial 0x4599. */
export function crc15(bits) {
  let crc = 0;
  for (const b of bits) {
    const feedback = b ^ (crc >> 14 & 1);
    crc = crc << 1 & 0x7fff;
    if (feedback) crc ^= 0x4599;
  }
  return crc;
}

/** Everything from the start bit to the end of the frame, as [{ bit, field, stuffed }]. id: "0F1" has 11 bits, "1020C040" has 29. */
export function frameBits(id, data, acknowledged = true) {
  const value = parseInt(id, 16), out = [], add = (field, bits) => bits.forEach((bit) => out.push({ bit, field, stuffed: false }));
  add("SOF", [0]);
  if (id.length > 3) { add("ID", toBits(Math.floor(value / 2 ** 18), 11)); add("CTRL", [1, 1]); add("ID", toBits(value % 2 ** 18, 18)); add("CTRL", [0, 0, 0]); } else { add("ID", toBits(value, 11)); add("CTRL", [0, 0, 0]); }
  add("DLC", toBits(data.length, 4));
  data.forEach((byte, i) => add("D" + i, toBits(byte, 8)));
  const crc = crc15(out.map((b) => b.bit));
  add("CRC", toBits(crc, 15));
  const wire = [];
  let run = 0, last = -1;
  for (const b of out) { // after five equal bits the sender puts in the opposite one
    wire.push(b);
    run = b.bit === last ? run + 1 : 1;
    last = b.bit;
    if (run === 5) { last = 1 - last; run = 1; wire.push({ bit: last, field: b.field, stuffed: true }); }
  }
  wire.push({ bit: 1, field: "END", stuffed: false }, { bit: acknowledged ? 0 : 1, field: "ACK", stuffed: false });
  for (let i = 0; i < 8; i++) wire.push({ bit: 1, field: "END", stuffed: false });
  return wire;
}

/** Reads a frame back: { id, data, crc, good }. Bits from the start bit on, stuffed bits included. */
export function readFrame(bits) {
  const out = [];
  let run = 0, last = -1, skip = false;
  const need = () => {
    if (out.length < 15) return 99;
    const long = out[13] === 1, head = long ? 39 : 19;
    return out.length < head ? 99 : head + 8 * Math.min(8, fromBits(out.slice(head - 4, head))) + 15;
  };
  for (const b of bits) {
    if (skip) { if (b === last) throw new Error("six equal bits"); run = 1; last = b; skip = false; if (out.length === need()) break; continue; }
    out.push(b);
    run = b === last ? run + 1 : 1;
    last = b;
    skip = run === 5;
    if (out.length === need() && !skip) break; // a stuffed bit may follow the checksum
  }
  if (out.length !== need()) throw new Error("too short");
  const long = out[13] === 1, head = long ? 39 : 19, end = out.length - 15;
  const id = long ? fromBits([...out.slice(1, 12), ...out.slice(14, 32)]) : fromBits(out.slice(1, 12));
  const data = Array.from({ length: (end - head) / 8 }, (_, i) => fromBits(out.slice(head + 8 * i, head + 8 * i + 8)));
  const crc = fromBits(out.slice(end));
  return { id: id.toString(16).toUpperCase().padStart(long ? 8 : 3, "0"), data, crc, good: crc === crc15(out.slice(0, end)) };
}

export const hex = (v, n = 2) => v.toString(16).toUpperCase().padStart(n, "0");
