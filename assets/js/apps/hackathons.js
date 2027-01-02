// Nine hackathons on a pixel map: click a pin or a row and look at the photos.
import { el, img } from "../wm.js";
import { Pix, loop } from "../pix.js";

const W = 264, H = 246, LEFT = 6, TOP = 62.75, SCALE = W / 28; // the same numbers as in tools/make_map.py
const mercator = (lat) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
export const place = (lon, lat) => [Math.round((lon - LEFT) * SCALE), Math.round((mercator(TOP) - mercator(lat)) * SCALE)];

export function openHackathons(ctx, first) {
  const { wm, t, hackathons, run, lang } = ctx, n = lang() === "pl" ? 1 : 0, p = new Pix(W, H);
  const old = wm.wins.find((w) => w.id === "hackathons");
  if (old) { wm.open({ id: "hackathons" }); if (first) old.show(first); return old; }
  const rows = el("div", { class: "rows events down" }, hackathons.map((h) => el("button", { "data-id": h.id, onclick: () => show(h.id, true) }, el("b", {}, h.place ? t("nth")(h.place) : ""), el("span", {}, h.brief || h.event), el("small", {}, h.date))));
  const detail = el("div", { class: "detail" });
  const body = el("div", { class: "hacks scroll" }, el("div", { class: "side" }, el("div", { class: "down screen" }, p.c), rows), detail);
  const win = wm.open({ id: "hackathons", title: t("hackathons"), icon: "globe", w: Math.min(790, wm.desk.offsetWidth - 20), h: Math.min(690, wm.desk.offsetHeight - 8), x: 100, y: 4, body, status: [t("hackCount"), t("hackNote")] });
  p.c.setAttribute("role", "img");
  p.c.setAttribute("aria-label", t("mapAlt"));
  let now = hackathons[0], pic = 0;

  const show = (id, scroll) => {
    now = hackathons.find((h) => h.id === id) || hackathons[0];
    pic = 0;
    for (const r of rows.children) r.classList.toggle("on", r.dataset.id === now.id);
    const h = now, project = ctx.project(h.repo), name = Array.isArray(h.project) ? h.project[n] : h.project;
    const photo = el("img", { class: "smooth", alt: "" }), note = el("div", { class: "note" }), strip = el("div", { class: "strip" });
    const turn = (k) => {
      pic = (k + h.photos.length) % h.photos.length;
      const x = ctx.photos.find((q) => q.id === h.photos[pic]);
      photo.src = `assets/photos/${x.id}.webp`;
      photo.alt = x[lang()];
      note.replaceChildren(x[lang()], x.credit ? el("small", {}, ctx.credit(x)) : "");
      [...strip.children].forEach((b, i) => b.classList.toggle("on", i === pic));
    };
    strip.append(...h.photos.map((x, i) => el("button", { "aria-label": ctx.photos.find((q) => q.id === x)[lang()], onclick: () => turn(i) }, el("img", { src: `assets/photos/${x}-t.webp`, alt: "", loading: "lazy" }))));
    const team = h.team.map((x, i) => (i ? x : `${x} (${h.captain ? t("captainOf")(h.captain) : t("captain")})`)).join(", ") + (h.others ? t("andOthers") : "");
    const facts = [[t("where"), `${h.city[n]}, ${h.days[n]}`], [t("place"), h.place ? t("placeOf")(h.place, h.of, h.task?.[n]) : null], [t("project"), name], [t("team"), h.team.length > 1 ? team : h.team.length ? t("solo") : null], [t("part"), h.part?.[n]]];
    detail.replaceChildren(
      h.photos.length ? el("button", { class: "view down", title: t("next"), "aria-label": t("next"), onclick: () => turn(pic + 1) }, photo) : el("div", { class: "view none down" }, img("camera_photo"), t("noPhotos")),
      h.photos.length ? note : "", h.photos.length > 1 ? strip : "",
      el("h2", {}, h.event), el("p", {}, h[lang()]),
      el("table", { class: "facts" }, facts.filter((f) => f[1]).map(([a, b]) => el("tr", {}, el("th", {}, a), el("td", {}, b)))),
      el("div", { class: "row wrap" },
        project ? el("button", { class: "btn", onclick: () => run("project:" + project.id) }, img("folder", true), project.name) : null,
        h.clips.map((c) => ctx.clips.find((x) => x.id === c)).map((c) => el("button", { class: "btn", title: c[lang()], onclick: () => run("clip:" + c.id) }, img("player", true), c.file)),
        h.links.map(([a, b]) => el("a", { class: "btn", href: b, target: "_blank", rel: "noopener" }, img("globe", true), a))));
    if (h.photos.length) turn(0);
    if (scroll && wm.small) detail.scrollIntoView({ block: "start" }); else detail.scrollTop = 0;
  };

  const map = new Image(), bun = new Image();
  map.src = "assets/map.png";
  bun.src = "assets/icons/cebularz-16.png";
  const at = hackathons.map((h) => place(...h.at));
  const home = place(22.57, 51.25);
  p.c.addEventListener("click", (e) => { // Warsaw had three of them: every click goes to the next one
    const [x, y] = wm.local(e, p.c), d = at.map(([a, b]) => Math.hypot(a - x, b - y)), best = Math.min(...d);
    if (best > 22) return;
    const here = hackathons.filter((h, i) => d[i] < best + 1), i = here.indexOf(now);
    show(here[(i + 1) % here.length].id, true);
  });
  let time = 0;
  const outline = (s, x, y, c, align) => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.text(s, x + a, y + b, "#102820", '11px "Okna Small"', align); p.text(s, x, y, c, '11px "Okna Small"', align); };
  const draw = () => {
    if (!map.complete || !map.naturalWidth) return;
    p.g.drawImage(map, 0, 0);
    let from = home;
    for (const to of at) { p.line(...from, ...to, "#a03020", 0, 2); from = to; }
    p.rect(home[0] - 2, home[1] - 2, 5, 5, "#102820"); p.rect(home[0] - 1, home[1] - 1, 3, 3, "#f2a01e");
    const count = {};
    hackathons.forEach((h, i) => {
      const key = at[i].join(), [x, y] = at[i];
      count[key] = (count[key] || 0) + 1;
      if (count[key] > 1) return;
      const same = hackathons.filter((_, k) => at[k].join() === key), on = same.includes(now), prize = same.some((q) => q.place), up = on ? Math.round(2 * Math.abs(Math.sin(time * 4))) : 0;
      p.line(x, y, x, y - 7 - up, "#102820");
      p.disc(x, y - 9 - up, on ? 5 : 4, "#102820"); p.disc(x, y - 9 - up, on ? 4 : 3, on ? "#fff" : prize ? "#ffd21e" : "#e23a30"); p.rect(x - 1, y - 10 - up, 2, 2, on ? "#000080" : "#fff");
      const [dx, dy, side] = h.label || [6, 3];
      outline((h.short || h.city[n]) + (same.length > 1 ? ` x${same.length}` : ""), x + dx, y + dy, on ? "#ffff80" : "#fff", side);
    });
    // a flatbread from Lublin makes the whole tour
    const legs = [home, ...at], u = (time * .45) % legs.length, k = Math.floor(u), a = legs[k], b = legs[(k + 1) % legs.length], f = Math.min(1, (u - k) * 1.6);
    if (bun.complete && bun.naturalWidth) p.g.drawImage(bun, Math.round(a[0] + (b[0] - a[0]) * f) - 8, Math.round(a[1] + (b[1] - a[1]) * f - 14 * Math.sin(Math.PI * f)) - 8);
  };
  const stop = loop((dt) => { if (!ctx.calm()) time += dt; draw(); }, () => wm.visible(win), 20);
  win.onclose = stop;
  win.show = show;
  win.node.addEventListener("keydown", (e) => { const k = hackathons.indexOf(now); if (e.key === "ArrowDown" && hackathons[k + 1]) { e.preventDefault(); show(hackathons[k + 1].id); } if (e.key === "ArrowUp" && k) { e.preventDefault(); show(hackathons[k - 1].id); } });
  win.test = { now: () => now.id };
  show(first || hackathons[0].id);
  return win;
}
