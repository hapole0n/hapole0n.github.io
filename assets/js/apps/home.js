// The first view: a film, a page about me that types itself, a photo from the same event and the list with its row lit.
import { el, img } from "../wm.js";
import { openPlayer, playerHeight } from "./player.js";
import { DRAWINGS } from "../things.js";

/** Places of the four windows. The film gets the most room, everything else is laid around it. */
export function places(W, H, small) {
  if (small) {
    const fh = playerHeight(W);
    return { page: { x: 0, y: 0, w: W, h: 156 }, film: { x: 0, y: 156, w: W, h: fh }, icons: 156 + fh };
  }
  const L = 154, gap = 6;
  const fw = Math.round(Math.min((W - L - 2 * gap) * (W < 900 ? 1 : .6), (H - (H < 480 ? 106 : 134) - 91) * 402 / 273 + 12)), fh = playerHeight(fw);
  const film = { x: L, y: gap, w: fw, h: fh }, x = L + fw + gap, w = W - x - gap;
  if (w < 200) return { film, page: { x: L, y: fh + 2 * gap, w: W - L - gap, h: Math.min(240, H - fh - 3 * gap) } };
  const ph = Math.max(224, Math.min(240, Math.round((H - 3 * gap) * .46)));
  return { film, page: { x, y: gap, w, h: ph }, photo: { x, y: ph + 2 * gap, w, h: H - ph - 3 * gap }, list: { x: L, y: fh + 2 * gap, w: fw, h: H - fh - 3 * gap } };
}

export function openPage(ctx, place = {}) {
  const { wm, t, run } = ctx;
  const pages = t("pages"), text = el("div", { class: "typed" }), page = el("div", { class: "oleh down" + ((place.w || 300) > 370 && !wm.small ? " wide" : ""), title: t("nextPage"), onclick: () => { nr = (nr + 1) % pages.length; at = 0; type(); } }, el("h1", {}, "Oleh Kropyva"), text);
  const win = wm.open({ id: "home", title: "oleh.txt", icon: "cebularz", w: 300, h: 210, x: 200, y: 30, ...place, calm: true, keep: true, body: page,
    menu: wm.small ? null : [[t("aboutTitle"), () => run("about")], [t("projects"), () => run("projects")], [t("hackathons"), () => run("hackathons")], [t("contact"), () => run("contact")]] });
  let nr = 0, at = 0, timer;
  const type = () => {
    clearTimeout(timer);
    if (ctx.hold) { timer = setTimeout(type, 45); return; } // the start-up text is still in front
    const lines = pages[nr], all = lines.reduce((n, l) => n + l.length + 1, 0);
    if (ctx.calm()) at = all;
    let left = at;
    text.replaceChildren(...lines.map((line, i) => {
      const part = line.slice(0, Math.max(0, left)), now = left >= 0 && (left <= line.length || i === lines.length - 1);
      const row = el("p", {}, left >= 0 ? el("b", {}, ">") : null, part.includes("@") && part === line ? el("a", { href: "mailto:" + line, onclick: (e) => e.stopPropagation() }, line) : part, now ? el("i", {}) : null);
      left -= line.length + 1;
      return row;
    }));
    if (ctx.calm()) return;
    if (at >= all) timer = setTimeout(() => { nr = (nr + 1) % pages.length; at = 0; type(); }, 6500); else { at++; timer = setTimeout(type, 45); }
  };
  type();
  win.onclose = () => clearTimeout(timer);
  return win;
}

function openPhoto(ctx, place) {
  const { wm, t, run, lang } = ctx, pic = el("img", { alt: "", class: "smooth" }), when = el("span", { class: "thin" }, ""), where = el("span", { class: "thin" }, "");
  const button = el("button", { class: "shot down", onclick: () => run(target) }, pic);
  let target = "photos";
  const win = wm.open({ id: "photo", title: "photo", icon: "photos", ...place, calm: true, keep: true, body: button, status: ["", ""] });
  win.status.replaceChildren(when, where);
  win.show = (c, i) => {
    const drawing = DRAWINGS[c.photo], p = ctx.photos.find((x) => x.id === c.photo), n = lang() === "pl" ? 1 : 0;
    const name = drawing ? drawing[0] : p.file || `photo_${String(i + 1).padStart(2, "0")}.jpg`, h = ctx.hackathons.find((x) => x.id === c.event), w = ctx.works.find((x) => x.id === c.work);
    pic.src = `assets/photos/${c.photo}.webp`;
    pic.style.objectPosition = c.photo === "ddds-box" ? "12% 100%" : ""; // its words stand in the lower left corner and have to be whole on every screen
    pic.alt = drawing ? drawing[n + 1] : p[lang()];
    button.classList.toggle("drawing", !!drawing);
    win.rename(name, "photos");
    when.textContent = c.date || (h || w).date;
    where.textContent = p?.short?.[n] || ctx.credit(p) || (h ? `${h.event}, ${h.short || h.city[n]}` : w[lang()][0]);
    target = drawing ? (ctx.project(w.repo) ? "project:" + ctx.project(w.repo).id : w.app || "player") : "photo:" + c.photo;
    button.setAttribute("aria-label", `${t("open")}: ${pic.alt}`);
  };
  return win;
}

function openList(ctx, place) {
  const { wm, hackathons, works, lang, clips, t } = ctx, box = el("div", { class: "rows down scroll" });
  const win = wm.open({ id: "list", title: "hackathons.txt", icon: "term", ...place, calm: true, keep: true, body: box });
  let kind = "";
  win.show = (c) => {
    const event = !!c.event, l = lang(), n = l === "pl" ? 1 : 0;
    if (kind !== (kind = event ? "event" : "work")) {
      win.rename(event ? "hackathons.txt" : "projects.txt", "term");
      box.replaceChildren(...(event ? hackathons : works).map((x) => {
        const clip = clips.find((k) => (event ? k.event : k.work) === x.id) || clips.find((k) => k.id === x.clips?.[0]);
        return el("button", { "data-id": x.id, onclick: () => (clip ? ctx.player()?.win.load(clip.id) : ctx.run("hackathon:" + x.id)) },
          el("b", {}, event ? (x.place ? t("nth")(x.place) : "") : x[l][0]), el("span", {}, event ? `${x.brief || x.event}, ${x.short || x.city[n]}` : x[l][1]), el("small", {}, x.date));
      }));
      box.classList.toggle("events", event);
    }
    for (const r of box.children) {
      const on = r.dataset.id === (c.event || c.work);
      r.classList.toggle("on", on);
      if (on) box.scrollTop = r.offsetTop - box.clientHeight / 2 + 9;
    }
  };
  return win;
}

export function openHome(ctx, first) {
  const { wm } = ctx, p = places(wm.desk.offsetWidth, wm.desk.offsetHeight, wm.small);
  const list = p.list && openList(ctx, p.list), photo = p.photo && openPhoto(ctx, p.photo);
  openPage(ctx, p.page);
  ctx.onclip = (c, i) => { for (const w of [list, photo]) if (w && wm.wins.includes(w)) w.show(c, i); };
  ctx.player = () => { const win = wm.wins.find((w) => w.id === "player"); return win && { win }; };
  return openPlayer(ctx, first, { ...p.film, calm: true, keep: true });
}

/** A yellow note next to the shortcuts, only until the first click. above: y is its lower edge. */
export function hint(ctx, root, x, y, text = ctx.t("hint"), above = false) {
  const note = el("div", { class: "balloon", role: "status", style: { left: x + "px", top: y + "px" } }, img("info", true), text);
  root.append(note);
  if (above) note.style.transform = "translateY(-100%)"; // stays right when the font arrives and the words need a second line
  const end = () => { note.remove(); clearTimeout(timer); root.removeEventListener("pointerdown", end, true); };
  const timer = setTimeout(end, 9000);
  root.addEventListener("pointerdown", end, true);
  return end;
}
