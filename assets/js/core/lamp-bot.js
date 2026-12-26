// What happens with a message to the lamp. No clock inside: the time comes as a parameter, so a test can replay a conversation.
import { NotUnderstood, change, level, newLamp, parse, settle } from "./lamp.js";
import { ANSWERS, say, span } from "./lamp-words.js";

export const NAME = { en: "lamp", pl: "lampa" }, SHORT = 20; // seconds of a sunset when nobody gave a length: the bot takes 30 minutes, nobody waits that long on a page
const hex = (rgb) => "#" + rgb.map((c) => c.toString(16).padStart(2, "0")).join("");

export class LampBot {
  constructor(language = "en", clock = () => new Date()) { this.lamp = newLamp(); this.jobs = []; this.last = 0; this.language = language; this.clock = clock; }

  message(text, now) {
    let r;
    try { r = parse(text, ["lamp", "lampa"]); } catch (e) {
      if (!(e instanceof NotUnderstood)) throw e;
      return say(this.language, "e_" + e.reason, { word: e.word.slice(0, 24) }) + (e.hint ? say(this.language, "e_hint", { hint: e.hint }) : "");
    }
    const l = r.language === "pl" ? "pl" : this.language;
    r.language = l;
    if (["sunset", "sunrise"].includes(r.value) && !r.duration) r.duration = SHORT;
    if (r.action === "help" || r.action === "whoami") return null;
    if (r.action === "status") { const s = settle(this.lamp, now); return say(l, "status", { lamp: NAME[l], state: s.on ? say(l, "is_on", { level: Math.round(level(s, now) * 100), hex: hex(s.rgb) }) + (s.mode ? ", " + ANSWERS[l].effects[s.mode] : "") : say(l, "is_off") }); }
    if (r.action === "list") return this.jobs.map((j) => this.planned(j, now)).join("\n") || say(l, "empty_list");
    if (r.action === "cancel") { const keep = this.jobs.filter((j) => r.value !== "all" && j.id !== r.value), n = this.jobs.length - keep.length; this.jobs = keep; return n || r.value === "all" ? say(l, "cancelled", { n }) : say(l, "no_job", { id: r.value }); }
    if (r.delay || r.clock) { const j = { id: ++this.last, due: now + (r.clock ? this.wait(r.clock) : r.delay), request: r }; this.jobs = [...this.jobs, j].slice(-50); return this.planned(j, now); }
    return this.order(r, now);
  }

  /** Seconds until a clock on the wall shows this time. */
  wait([h, m]) { const d = this.clock(), t = new Date(d); t.setHours(h, m, 0, 0); if (t <= d) t.setDate(t.getDate() + 1); return (t - d) / 1000; }

  order(r, now) { this.lamp = change(settle(this.lamp, now), r, now); return this.words(this.lamp, r); }

  words(lamp, r) {
    const l = r.language, kind = !lamp.on || r.action === "off" ? "off" : r.action === "step" ? "brightness" : r.action;
    return say(l, kind, { lamp: NAME[l], level: lamp.brightness, hex: hex(lamp.rgb), effect: ANSWERS[l].effects[lamp.mode] }) + (r.level ? `, ${r.level}%` : "") + (r.duration ? say(l, "for", { time: span(r.duration) }) : "") + (r.fade ? say(l, "over", { time: span(r.fade) }) : "");
  }

  planned(j, now) {
    const r = j.request, l = r.language, clock = r.clock && `${String(r.clock[0]).padStart(2, "0")}:${String(r.clock[1]).padStart(2, "0")}`;
    return say(l, "planned", { id: j.id, what: this.words(change(settle(this.lamp, now), r, now), r), when: say(l, r.daily ? "daily" : r.clock ? "at" : "in", { clock, time: span(j.due - now) }) });
  }

  /** Runs what is due. Returns the answers. */
  tick(now) {
    this.lamp = settle(this.lamp, now);
    const due = this.jobs.filter((j) => j.due <= now);
    if (!due.length) return [];
    this.jobs = this.jobs.filter((j) => j.due > now).concat(due.filter((j) => j.request.daily).map((j) => ({ ...j, due: j.due + 86400 })));
    return due.map((j) => this.order(j.request, now));
  }
}
