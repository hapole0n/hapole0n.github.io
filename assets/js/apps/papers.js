// Windows with text, lists and pictures.
import { el, img } from "../wm.js";

/** A folder: tree on the left, icons on the right. groups: [id, name, icon, [[icon, name, hint, action], ...]]. */
function folder(ctx, { id, title, icon, groups, ...place }) {
  const { wm, t } = ctx, grid = el("div", { class: "grid down scroll" }), tree = el("div", { class: "tree down scroll" });
  const count = el("span", { class: "thin" }, ""), hint = el("span", { class: "thin" }, "");
  const show = (k) => {
    const group = groups.find((g) => g[0] === k) || groups[0];
    grid.replaceChildren(...group[3].map(([ic, name, line, go]) => el("button", { onclick: go, title: line, onpointerenter: () => { hint.textContent = line; }, onfocus: () => { hint.textContent = line; } }, img(ic), el("span", {}, name))));
    tree.replaceChildren(...groups.map((g) => el("button", { class: g === group ? "on" : "", onclick: () => show(g[0]) }, img(g[2], true), g[1])));
    count.textContent = `${group[3].length} ${t("objects")}`;
    hint.textContent = "";
    grid.scrollTop = 0;
  };
  const win = wm.open({ id, title, icon, w: 520, h: 330, x: 210, y: 46, ...place, body: el("div", { class: "files" }, groups.length > 1 ? tree : null, grid), status: ["", ""] });
  win.status.replaceChildren(count, hint);
  show(groups[0][0]);
  win.show = show;
  return win;
}

export function openProjects(ctx) {
  const { t, projects, themes, run, lang } = ctx;
  const cells = (list) => list.map((p) => [p.icon, p.name, p[lang()].line, () => run("project:" + p.id)]);
  return folder(ctx, { id: "projects", title: t("projects"), icon: "folder", groups: [["all", t("all"), "computer", cells(projects)],
    ...themes.map((th) => [th.id, th[lang()], "folder", cells(projects.filter((p) => p.themes.includes(th.id)))]).filter((g) => g[3].length)] });
}

export function openPrograms(ctx) {
  const { t, programs, run } = ctx;
  return folder(ctx, { id: "programs", title: t("demos"), icon: "joystick", w: 420, h: 290, groups: [["all", t("demos"), "joystick", programs.map(([id, icon, name]) => [icon, name(), t("programs")[id], () => run(id)])]] });
}

export function openProject(ctx, id) {
  const { wm, t, projects, run, lang } = ctx, p = projects.find((x) => x.id === id || x.repo === id);
  if (!p) return null;
  // the entry may name a program and a film, otherwise the ones that belong to the same work are taken
  const work = ctx.works.find((w) => w.repo === p.repo), app = p.app || work?.app, clip = ctx.clips.find((c) => c.id === p.clip) || ctx.clips.find((c) => work && c.work === work.id) || ctx.clips.find((c) => ctx.hackathons.find((h) => h.id === c.event)?.repo === p.repo);
  const url = `https://github.com/hapole0n/${p.repo}`, d = p[lang()];
  const shot = el("img", { alt: "", src: p.banner, loading: "eager" });
  const tries = [p.banner.replace(/\.gif$/, ".webp"), p.banner.replace(/\.webp$/, ".gif")].filter((x) => x !== p.banner); // a new banner may have the other format
  shot.addEventListener("error", () => { const next = tries.shift(); if (next) shot.src = next; else shot.replaceWith(el("div", { class: "nopic" }, img(p.icon))); });
  const body = el("div", { class: "project pad scroll", style: { height: "100%" } }, el("div", { class: "shot down" }, shot), el("h2", {}, p.name), el("p", {}, d.text),
    d.facts.length ? el("div", { class: "down", style: { padding: "2px" } }, el("table", {}, d.facts.map(([k, v]) => el("tr", {}, el("td", {}, k), el("td", {}, v))))) : null,
    el("div", { class: "row wrap", style: { marginTop: "8px" } }, el("a", { class: "btn", href: url, target: "_blank", rel: "noopener" }, img("globe", true), t("openRepo")),
      ctx.has(app) ? el("button", { class: "btn", onclick: () => run(app) }, img("joystick", true), t("runDemo")) : null,
      clip ? el("button", { class: "btn", onclick: () => run("clip:" + clip.id) }, img("player", true), t("watch")) : null));
  return wm.open({ id: "project:" + p.id, title: p.name, icon: p.icon, w: 448, h: wm.small ? undefined : Math.min(410, wm.desk.offsetHeight - 6), x: 260, y: 8, body, status: [p.date, "hapole0n/" + p.repo] });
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

export function openPhotos(ctx, first) {
  const { wm, t, photos, lang } = ctx;
  const old = wm.wins.find((w) => w.id === "photos");
  if (old) { wm.open({ id: "photos" }); if (first) old.show(photos.findIndex((p) => p.id === first)); return old; }
  let i = 0;
  const pic = el("img", { alt: "", class: "smooth" }), note = el("div", { class: "note" }, "");
  const strip = el("div", { class: "strip" }, photos.map((p, k) => el("button", { onclick: () => show(k), "aria-label": p[lang()] }, el("img", { src: `assets/photos/${p.id}-t.webp`, alt: "", loading: "lazy", width: "48", height: "36" }))));
  const count = el("span", {}, "");
  const show = (k) => {
    i = (k + photos.length) % photos.length;
    const p = photos[i];
    pic.src = `assets/photos/${p.id}.webp`;
    pic.alt = p[lang()];
    note.replaceChildren(p[lang()], p.credit ? el("small", {}, p.credit) : "");
    count.textContent = `${i + 1} / ${photos.length}`;
    [...strip.children].forEach((b, n) => b.classList.toggle("on", n === i));
    strip.scrollLeft = strip.children[i].offsetLeft - strip.clientWidth / 2 + 26;
  };
  const body = el("div", { class: "photos" }, el("button", { class: "view down", "aria-label": t("next"), onclick: () => show(i + 1) }, pic), note, strip,
    el("div", { class: "row" }, el("button", { class: "btn", "aria-label": t("back"), onclick: () => show(i - 1) }, "<"), el("button", { class: "btn", "aria-label": t("next"), onclick: () => show(i + 1) }, ">"), el("span", { class: "grow" }), count));
  const win = wm.open({ id: "photos", title: t("photos"), icon: "photos", w: Math.min(560, wm.desk.offsetWidth - 10), h: Math.min(520, wm.desk.offsetHeight - 4), x: 220, y: 2, body });
  win.node.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); });
  win.show = show;
  show(first ? Math.max(0, photos.findIndex((p) => p.id === first)) : 0);
  return win;
}
