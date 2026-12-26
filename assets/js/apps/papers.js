// Windows with text, lists and pictures.
import { el, img, iconUrl } from "../wm.js";

export function openWelcome(ctx) {
  const { wm, t, run } = ctx;
  const body = el("div", { class: "hello" },
    el("div", { class: "pic down" }, el("img", { src: "assets/photos/stage.png", alt: t("photoStage") })),
    el("div", {}, el("h1", {}, "Oleh", el("br"), "Kropyva"), el("p", {}, t("lead")),
      el("ul", {}, ["robot", "chart", "lock"].map((n, i) => el("li", {}, img(n, true), t("areas")[i]))),
      el("div", { class: "row" }, el("button", { class: "btn", onclick: () => run("projects") }, t("projects")), el("button", { class: "btn", onclick: () => run("aes") }, t("tryDemo")))));
  return wm.open({ id: "welcome", title: "cebularz", icon: "cebularz", w: 388, x: wm.small ? 0 : 96, y: wm.small ? 0 : 10, fixed: true, body,
    menu: [[t("projects"), () => run("projects")], [t("hackathons"), () => run("hackathons")], [t("photos"), () => run("photos")], [t("contact"), () => run("contact")]],
    status: [t("city"), "github.com/hapole0n"] });
}

export function openProjects(ctx, theme = "all") {
  const { wm, t, projects, themes, run, lang } = ctx;
  const grid = el("div", { class: "grid down scroll" }), tree = el("div", { class: "tree down scroll" });
  const count = el("span", { class: "thin" }, ""), hint = el("span", { class: "thin" }, "");
  const show = (id) => {
    const list = projects.filter((p) => id === "all" || p.themes.includes(id));
    grid.replaceChildren(...list.map((p) => el("button", { onclick: () => run("project:" + p.id), onpointerenter: () => { hint.textContent = p[lang()].line; } }, img(p.icon), el("span", {}, p.name))));
    tree.replaceChildren(...[["all", t("all"), "computer"], ...themes.map((th) => [th.id, th[lang()], "folder"])].map(([k, name, ic]) => el("button", { class: k === id ? "on" : "", onclick: () => show(k) }, img(ic, true), name)));
    count.textContent = `${list.length} ${t("objects")}`;
    hint.textContent = "";
    grid.scrollTop = 0;
  };
  const win = wm.open({ id: "projects", title: t("projects"), icon: "folder", w: 520, h: 330, x: 210, y: 46, body: el("div", { class: "files" }, tree, grid), status: ["", ""] });
  win.status.replaceChildren(count, hint);
  show(theme);
  win.show = show;
  return win;
}

export function openProject(ctx, id) {
  const { wm, t, projects, run, lang } = ctx, p = projects.find((x) => x.id === id);
  if (!p) return null;
  const url = `https://github.com/hapole0n/${p.repo}`, d = p[lang()];
  const shot = el("img", { alt: "", src: p.banner, loading: "eager" });
  shot.addEventListener("error", () => { shot.replaceWith(el("div", { style: { width: "420px", height: "140px", display: "flex", alignItems: "center", justifyContent: "center" } }, img(p.icon))); });
  const body = el("div", { class: "project pad scroll", style: { height: "100%" } }, el("div", { class: "shot down" }, shot), el("h2", {}, p.name), el("p", {}, d.text),
    d.facts.length ? el("div", { class: "down", style: { padding: "2px" } }, el("table", {}, d.facts.map(([k, v]) => el("tr", {}, el("td", {}, k), el("td", {}, v))))) : null,
    el("div", { class: "row", style: { marginTop: "8px", flexWrap: "wrap" } }, el("a", { class: "btn", href: url, target: "_blank", rel: "noopener" }, img("globe", true), t("openRepo")),
      p.app ? el("button", { class: "btn", onclick: () => run(p.app) }, img("joystick", true), t("runDemo")) : null,
      p.clip ? el("button", { class: "btn", onclick: () => run("clip:" + p.clip) }, img("player", true), t("watch")) : null));
  return wm.open({ id: "project:" + id, title: p.name, icon: p.icon, w: 448, h: wm.small ? undefined : Math.min(410, wm.desk.offsetHeight - 6), x: 260, y: 8, body, status: [p.date, "hapole0n/" + p.repo] });
}

export function openHackathons(ctx) {
  const { wm, t, hackathons, run, lang } = ctx;
  const rows = hackathons.map((h) => el("tr", { class: h.open ? "link" : "", onclick: h.open ? () => run(h.open) : undefined }, el("td", {}, el("b", {}, h.place)), el("td", {}, h.event), el("td", {}, Array.isArray(h.city) ? h.city[lang() === "pl" ? 1 : 0] : h.city), el("td", {}, h.date), el("td", {}, h[lang()])));
  const table = el("table", { class: "list" }, el("thead", {}, el("tr", {}, t("hackHead").map((x) => el("th", {}, x)))), el("tbody", {}, rows));
  return wm.open({ id: "hackathons", title: "hackathons.txt", icon: "notepad", w: 636, h: 236, x: 130, y: 150, body: el("div", { class: "down scroll", style: { height: "100%", padding: "2px" } }, table), status: [t("hackCount"), t("hackNote")] });
}

export function openAbout(ctx) {
  const { wm, t } = ctx;
  const parts = t("about").map(([h, ...ps]) => [el("h2", {}, h), ...ps.map((x) => (Array.isArray(x) ? el("ul", {}, x.map((li) => el("li", {}, li))) : el("p", {}, x)))]);
  return wm.open({ id: "about", title: t("aboutTitle"), icon: "info", w: 400, h: 320, x: 240, y: 60, body: el("div", { class: "down scroll", style: { height: "100%", padding: "2px" } }, el("div", { class: "paper" }, parts)) });
}

export function openContact(ctx) {
  const { wm, t, contacts } = ctx;
  const done = el("span", {}, "");
  const rows = contacts.map((c) => el("div", { class: "row", style: { marginBottom: "6px" } }, img(c.icon), el("div", { class: "grow" }, el("div", { style: { color: "#404040" } }, c.name || t(c.key)), el("a", { href: c.url, target: c.url.startsWith("mailto") ? undefined : "_blank", rel: "noopener me", style: { userSelect: "text" } }, c.text)),
    c.copy ? el("button", { class: "btn", onclick: async () => { try { await navigator.clipboard.writeText(c.copy); done.textContent = t("copied"); } catch { done.textContent = c.copy; } } }, t("copy")) : null));
  return wm.open({ id: "contact", title: t("contact"), icon: "mail", w: 310, x: 330, y: 90, fixed: true, body: el("div", { class: "pad" }, rows, done) });
}

export function openPhotos(ctx, first = 0) {
  const { wm, t, photos, lang } = ctx;
  let i = first, full = false;
  const pic = el("img", { alt: "" }), note = el("div", { style: { minHeight: "30px", padding: "0 2px" } }, "");
  const strip = el("div", { class: "strip" }, photos.map((p, k) => el("button", { onclick: () => show(k), "aria-label": p[lang()] }, el("img", { src: `assets/photos/${p.id}-t.png`, alt: "", loading: "lazy" }))));
  const mode = el("button", { class: "btn", onclick: () => { full = !full; mode.textContent = full ? t("colMany") : t("colFew"); show(i); } }, t("colFew"));
  const count = el("span", {}, "");
  const show = (k) => {
    i = (k + photos.length) % photos.length;
    const p = photos[i];
    pic.className = full ? "smooth" : "";
    pic.src = `assets/photos/${p.id}.${full ? "webp" : "png"}`;
    pic.alt = p[lang()];
    note.textContent = p[lang()];
    count.textContent = `${i + 1} / ${photos.length}`;
    [...strip.children].forEach((b, n) => b.classList.toggle("on", n === i));
    strip.children[i].scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const body = el("div", { class: "photos" }, el("div", { class: "view down" }, pic), note, strip,
    el("div", { class: "row" }, el("button", { class: "btn", onclick: () => show(i - 1) }, "<"), el("button", { class: "btn", onclick: () => show(i + 1) }, ">"), mode, el("span", { class: "grow" }), count));
  const win = wm.open({ id: "photos", title: t("photos"), icon: "photos", w: 440, h: Math.min(442, wm.desk.offsetHeight - 4), x: 270, y: 2, body });
  win.node.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); });
  show(i);
  return win;
}
export { iconUrl };
