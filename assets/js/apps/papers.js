// Windows with text, lists and pictures.
import { el, img } from "../wm.js";

/** A folder with the programs of the page. */
export function openPrograms(ctx) {
  const { wm, t, programs, run } = ctx, hint = el("span", { class: "thin" }, "");
  const grid = el("div", { class: "grid down scroll" }, programs.map(([id, icon, name]) => {
    const line = t("programs")[id], tell = () => { hint.textContent = line; };
    return el("button", { onclick: () => run(id), title: line, onpointerenter: tell, onfocus: tell }, img(icon), el("span", {}, name()));
  }));
  const win = wm.open({ id: "programs", title: t("demos"), icon: "joystick", w: 420, h: 290, x: 210, y: 46, body: el("div", { class: "files" }, grid), status: ["", ""] });
  win.status.replaceChildren(el("span", { class: "thin" }, `${programs.length} ${t("objects")}`), hint);
  return win;
}

export function openAbout(ctx) {
  const { wm, t, jobs, lang, run } = ctx, n = lang() === "pl" ? 1 : 0;
  const photo = (id) => { const p = ctx.photos.find((x) => x.id === id); return el("figure", {}, el("button", { class: "down", onclick: () => run("photo:" + id), "aria-label": p[lang()] }, el("img", { class: "smooth", src: `assets/photos/${id}.webp`, alt: p[lang()], loading: "lazy" })), el("figcaption", {}, p.credit || p[lang()])); };
  const paper = el("div", { class: "paper about" },
    el("div", { class: "me" }, photo("krakow"), el("div", {}, el("h1", {}, "Oleh Kropyva"), t("aboutMe").map((x) => el("p", {}, x)),
      el("div", { class: "row wrap" }, el("button", { class: "btn", onclick: () => run("projects") }, img("folder", true), t("projects")), el("button", { class: "btn", onclick: () => run("hackathons") }, img("globe", true), t("hackathons")), el("button", { class: "btn", onclick: () => run("book") }, img("slides", true), t("book"))))),
    el("h2", {}, t("jobs")), el("table", { class: "facts" }, jobs.map((j) => el("tr", {}, el("th", {}, Array.isArray(j.when) ? j.when[n] : j.when), el("td", {}, el("b", {}, j.where), ": ", j[lang()])))),
    el("h2", {}, t("studies")), el("table", { class: "facts" }, t("studyRows").map(([a, b]) => el("tr", {}, el("th", {}, a), el("td", {}, b)))),
    el("h2", {}, "PRIvE"), el("p", {}, t("prive")), el("div", { class: "trio" }, ["prive-stand", "prive-car", "prive-team"].map(photo)),
    el("p", {}, el("a", { class: "btn", href: "https://weii.pollub.pl/aktualnosci/aktywni-studenci-w-kole-naukowym-elektroniki-samochodowej-i-uzytkowej-prive-619.html", target: "_blank", rel: "noopener" }, img("globe", true), t("priveLink"))),
    t("aboutMore").map(([h, ...ps]) => [el("h2", {}, h), ...ps.map((x) => el("p", {}, x))]));
  return wm.open({ id: "about", title: t("aboutTitle"), icon: "info", w: 560, h: Math.min(446, wm.desk.offsetHeight - 6), x: 200, y: 10, body: el("div", { class: "down scroll frame" }, paper) });
}

export function openContact(ctx) {
  const { wm, t, contacts } = ctx;
  const done = el("span", { role: "status" }, "");
  const rows = contacts.map((c) => el("div", { class: "row", style: { marginBottom: "6px" } }, img(c.icon), el("div", { class: "grow" }, el("div", { style: { color: "#404040" } }, c.name || t(c.key)), el("a", { href: c.url, target: c.url.startsWith("mailto") ? undefined : "_blank", rel: "noopener me", style: { userSelect: "text" } }, c.text)),
    c.copy ? el("button", { class: "btn", onclick: async () => { try { await navigator.clipboard.writeText(c.copy); done.textContent = t("copied"); } catch { done.textContent = c.copy; } } }, t("copy")) : null));
  return wm.open({ id: "contact", title: t("contact"), icon: "mail", w: 310, x: 330, y: 90, fixed: true, body: el("div", { class: "pad" }, rows, done) });
}

const READABLE = 760; // pixels of the screen: a drawing with words is never narrower than this when it is large

export function openPhotos(ctx, first) {
  const { wm, t, photos, lang } = ctx;
  const old = wm.wins.find((w) => w.id === "photos");
  if (old) { wm.open({ id: "photos" }); if (first) old.visit(first); return old; }
  let i = 0, large = false, full = false;
  const pic = el("img", { alt: "", class: "smooth", onload: () => size() }), turn = el("button", { class: "pic", onclick: () => (photos[i].big ? grow(!large) : show(i + 1)) }, pic), view = el("div", { class: "view down scroll" }, turn);
  const note = el("div", { class: "note" }, ""), count = el("span", {}, ""), more = el("button", { class: "btn", "aria-pressed": "false", onclick: () => grow(!large) }, t("large"));
  const strip = el("div", { class: "strip" }, photos.map((p, k) => el("button", { onclick: () => show(k), "aria-label": p[lang()] }, el("img", { src: `assets/photos/${p.id}-t.webp`, alt: "", loading: "lazy", width: "48", height: "36" }))));
  const show = (k) => {
    i = (k + photos.length) % photos.length;
    const p = photos[i];
    pic.src = `assets/photos/${p.id}.webp`;
    pic.alt = p[lang()];
    turn.setAttribute("aria-label", t(p.big ? "large" : "next"));
    more.hidden = wm.small && !p.big; // on a phone every window is as large as it gets
    note.replaceChildren(p[lang()], p.credit ? el("small", {}, ctx.credit(p)) : "");
    count.textContent = `${i + 1} / ${photos.length}`;
    [...strip.children].forEach((b, n) => b.classList.toggle("on", n === i));
    strip.scrollLeft = strip.children[i].offsetLeft - strip.clientWidth / 2 + 26;
    size();
  };
  /** The picture fits into the window. A large one with words may be wider, then it can be scrolled. */
  const size = () => {
    const fitting = Math.min(view.offsetWidth, view.offsetHeight * pic.naturalWidth / pic.naturalHeight || 0);
    pic.style.width = large && fitting ? Math.floor(photos[i].big ? Math.max(fitting, READABLE / wm.scale) : fitting) + "px" : "";
  };
  const grow = (on) => {
    if (on !== large && on) full = win.node.classList.contains("full");
    large = on;
    win.node.classList.toggle("full", on || full);
    body.classList.toggle("large", on);
    more.classList.toggle("on", on);
    more.setAttribute("aria-pressed", String(on));
    size();
  };
  const body = el("div", { class: "photos" }, view, note, strip,
    el("div", { class: "row" }, el("button", { class: "btn", "aria-label": t("back"), onclick: () => show(i - 1) }, "<"), el("button", { class: "btn", "aria-label": t("next"), onclick: () => show(i + 1) }, ">"), more, el("span", { class: "grow" }), count));
  const win = wm.open({ id: "photos", title: t("photos"), icon: "photos", w: Math.min(560, wm.desk.offsetWidth - 10), h: Math.min(520, wm.desk.offsetHeight - 4), x: 220, y: 2, body });
  const watch = new ResizeObserver(() => size());
  watch.observe(view);
  win.onclose = () => watch.disconnect();
  win.node.addEventListener("keydown", (e) => {
    if (large && photos[i].big) return; // the arrows move the picture
    if (e.key === "ArrowRight") show(i + 1);
    if (e.key === "ArrowLeft") show(i - 1);
  });
  win.show = show;
  win.visit = (id) => { show(Math.max(0, photos.findIndex((p) => p.id === id))); grow(!!photos[i].big); };
  if (first) win.visit(first); else show(0);
  return win;
}
