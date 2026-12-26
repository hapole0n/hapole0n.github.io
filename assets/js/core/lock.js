// A lock with four levels, new codes every time. The visitor reads bits from the wire and types the byte.
import { frameBits, hex, toBits } from "./can.js";

/** Bits of one UART character on the wire: start, eight data bits from the lowest, parity (E, O or N), stop. */
export function uartBits(byte, parity = "E") {
  const data = toBits(byte, 8).reverse(), ones = data.reduce((a, b) => a + b, 0) % 2;
  return [0, ...data, ...(parity === "N" ? [] : [parity === "E" ? ones : 1 - ones]), 1];
}

/** CRC-16 of Modbus, polynomial 0xA001, start 0xFFFF. */
export function crc16(bytes) {
  let crc = 0xffff;
  for (const b of bytes) { crc ^= b; for (let i = 0; i < 8; i++) crc = crc & 1 ? crc >> 1 ^ 0xa001 : crc >> 1; }
  return crc;
}
export const withCrc = (bytes) => { const c = crc16(bytes); return [...bytes, c & 255, c >> 8]; };

const reversed = (byte) => parseInt([...byte.toString(2).padStart(8, "0")].reverse().join(""), 2);

/** One lock. dice() gives numbers from 0 to 1, so a test can repeat a game. */
export function newLock(dice = Math.random) {
  const pick = (list) => list[Math.floor(dice() * list.length)], byte = () => { for (;;) { const b = 1 + Math.floor(dice() * 254); if (b !== reversed(b) && b.toString(2).replace(/0/g, "").length > 1) return b; } };
  const uart = { kind: "uart", baud: pick([9600, 19200, 57600, 115200]), parity: pick(["E", "O"]), key: byte() };
  const spi = { kind: "spi", rate: pick([125, 250, 500]), mode: Math.floor(dice() * 4), key: byte() };
  let can;
  do { // at least one stuffed bit has to be inside the data byte, that is the point of this level
    const id = 0x100 + Math.floor(dice() * 0x600), key = byte();
    can = { kind: "can", rate: pick([125, 250, 500]), id: hex(id, 3), key, wire: frameBits(hex(id, 3), [key]) };
  } while (!can.wire.some((b) => b.field === "D0" && b.stuffed));
  const slave = 1 + Math.floor(dice() * 120), high = byte(), low = byte();
  const modbus = { kind: "modbus", baud: 9600, parity: "E", slave, register: 1 + Math.floor(dice() * 90), key: high * 256 + low, frame: withCrc([slave, 3, 2, high, low]) };
  return [uart, spi, can, modbus];
}

/** The rows of bits that are shown for a level: [{ bits: [{ bit, name, data, stuffed }] }]. */
export function rows(level) {
  const char = (b) => ({ bits: uartBits(b, level.parity).map((bit, i, all) => ({ bit, data: i > 0 && i < 9, name: i === 0 ? "start" : i === all.length - 1 ? "stop" : i > 8 ? "parity" : "" })) });
  if (level.kind === "uart") return [char(level.key)];
  if (level.kind === "modbus") return [char(level.key >> 8), char(level.key & 255)];
  if (level.kind === "spi") return [{ bits: toBits(level.key, 8).map((bit) => ({ bit, data: true, name: "" })) }];
  const at = level.wire.findIndex((b) => b.field === "D0"), end = level.wire.findLastIndex((b) => b.field === "D0");
  return [{ bits: level.wire.slice(at - 1, end + 2).map((b) => ({ bit: b.bit, stuffed: b.stuffed, data: b.field === "D0", name: b.field === "D0" ? "" : b.field })) }];
}

/** What the visitor typed: "open", or the name of the mistake. */
export function check(level, text) {
  const clean = text.trim().replace(/^0x/i, "").replace(/\s/g, ""), size = level.kind === "modbus" ? 4 : 2;
  if (!new RegExp(`^[0-9a-f]{${size}}$`, "i").test(clean)) return "form";
  const v = parseInt(clean, 16), k = level.key;
  if (v === k) return "open";
  if (level.kind === "modbus") {
    if (v === (k & 255) * 256 + (k >> 8)) return "swapped";
    return v === reversed(k >> 8) * 256 + reversed(k & 255) ? "backwards" : "crc";
  }
  if (v === reversed(k)) return "backwards";
  if (v === (k ^ 255)) return "inverted";
  if (level.kind === "can" && v === parseInt(level.wire.filter((b) => b.field === "D0").slice(0, 8).map((b) => b.bit).join(""), 2)) return "stuffed";
  return "wrong";
}
