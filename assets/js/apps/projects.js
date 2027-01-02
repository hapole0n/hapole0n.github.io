// The window "Projects": six main projects as large cards, everything else in groups, a search field and a filter by language. And the window of one project.
import { el, img, iconUrl } from "../wm.js";
import { find, languages } from "../core/find.js";

/** The small picture of a project, or its icon while there is none (plain), or when the picture does not come. */
function picture(p) {
  const icon = () => el("img", { class: "icon", src: iconUrl(p.icon), alt: "" });
  if (p.plain) return icon();
  const pic = el("img", { class: "smooth", alt: "", draggable: "false" });
  pic.addEventListener("error", () => pic.replaceWith(icon()), { once: true });
  pic.src = `assets/projects/${p.repo}.webp`;
  return pic;
}

export function openProjects(ctx) {
  const { wm, t, projects, run } = ctx, lang = ctx.lang(), now = { text: "", group: "", lang: "" }, groups = ctx.groups.filter((g) => projects.some((p) => p.group === g.id));
  const mouse = !matchMedia("(pointer: coarse)").matches; // on a phone a focus in the field would open the keyboard
  const list = el("div", { class: "scroll list" }), tree = el("div", { class: "tree down scroll" }), nodes = new Map(), playing = new Map();

  // a picture is fetched when its place comes into view, a film when its card has stood there for a moment
  const near = new IntersectionObserver((seen) => {
    for (const { target, isIntersecting } of seen) {
      if (!isIntersecting) continue;
      near.unobserve(target);
      target.prepend(picture(target.project));
    }
  }, { root: list, rootMargin: "60px 0px" });
  const films = new IntersectionObserver((seen) => {
    for (const { target, intersectionRatio } of seen) { // isIntersecting means different things in different browsers
      clearTimeout(playing.get(target));
      const film = target.querySelector("video");
      if (intersectionRatio < .6) film?.pause();
      else playing.set(target, setTimeout(() => {
        const v = film || el("video", { muted: true, loop: true, playsinline: true, tabindex: "-1", "aria-hidden": "true", src: `assets/projects/${target.project.repo}.mp4` });
        v.muted = true;
        if (!film) { v.addEventListener("playing", () => v.classList.add("on"), { once: true }); target.append(v); }
        v.play().catch(() => {}); // a phone that saves its battery says no, the picture stays
      }, 350));
    }
  }, { root: list, threshold: .6 });
  const thumb = (p, film) => {
    const box = el("span", { class: "thumb down" });
    box.project = p;
    near.observe(box);
    if (film && !ctx.calm() && !navigator.connection?.saveData) films.observe(box);
    return box;
  };

  /** The same project looks different as a card and as a row. Every node is made once, so a picture is never fetched twice. */
  const item = (p, card) => {
    const key = (card ? "card " : "row ") + p.repo;
    if (!nodes.has(key)) {
      const tell = () => { hint.textContent = p[lang].number || p.repo; };
      nodes.set(key, el("button", { class: card ? "card" : "line", "data-repo": p.repo, onclick: () => run("project:" + p.id), onpointerenter: tell, onfocus: tell }, thumb(p, card),
        el("span", {}, el("b", {}, p.name), el("span", {}, p[lang].line)), card ? null : el("small", {}, el("span", {}, p.langs.join(", ")), el("span", {}, p.date))));
    }
    return nodes.get(key);
  };
  const part = (title, hits, card) => hits.length ? [el("h3", { class: "up" }, el("span", {}, title), el("span", {}, String(hits.length))), el("div", { class: card ? "cards" : "lines" }, hits.map((p) => item(p, card)))] : [];

  function show() {
    const hits = find(projects, now, groups), name = groups.find((g) => g.id === now.group)?.[lang];
    list.replaceChildren(...(!projects.length ? [el("div", { class: "nothing" }, img("error"), el("p", {}, t("noNetwork")))]
      : !hits.length ? [el("div", { class: "nothing" }, img("question"), el("p", {}, t("nothing")), el("button", { class: "btn", onclick: () => { win.show(""); if (mouse) field.focus(); } }, t("everything")))]
      : now.text.trim() ? part(t("results"), hits)
        : now.group ? part(name, hits)
          : [...part(t("mainProjects"), hits.filter((p) => p.main), true), ...groups.flatMap((g) => part(hits.some((p) => p.group === g.id && p.main) ? t("others")(g[lang]) : g[lang], hits.filter((p) => p.group === g.id && !p.main)))]));
    list.scrollTop = 0;
    // numbers beside the groups and the languages: what a click there would show
    const inGroup = (id) => find(projects, { ...now, group: id }, groups).length, all = [["", t("all"), "computer"], ...groups.map((g) => [g.id, g[lang], "folder"])].map((g) => [...g, inGroup(g[0])]);
    tree.replaceChildren(...all.map(([id, text, icon, n]) => el("button", { class: (id === now.group ? "on" : "") + (n ? "" : " none"), "aria-pressed": String(id === now.group), "data-group": id, onclick: () => { now.group = id; show(); tree.querySelector(".on").focus(); } }, img(icon, true), el("span", {}, text), el("small", {}, String(n)))));
    group.replaceChildren(...all.filter(([id, , , n]) => n || id === now.group).map(([id, text, , n]) => el("option", { value: id, selected: id === now.group }, `${id ? text : t("allGroups")} (${n})`)));
    const rest = find(projects, { ...now, lang: "" }, groups), spoken = languages(rest);
    if (now.lang && !spoken.some(([l]) => l === now.lang)) spoken.push([now.lang, 0]);
    speech.replaceChildren(el("option", { value: "" }, t("allLanguages")), ...spoken.map(([l, n]) => el("option", { value: l, selected: l === now.lang }, `${l} (${n})`)));
    count.textContent = t("found")(hits.length, projects.length);
    hint.textContent = "";
  }

  const field = el("input", { class: "field grow", type: "search", placeholder: t("findHint"), "aria-label": t("find"), spellcheck: "false", autocomplete: "off", enterkeyhint: "search", oninput: () => { now.text = field.value; show(); } });
  const group = el("select", { class: "field groups", "aria-label": t("group"), onchange: () => { now.group = group.value; show(); } });
  const speech = el("select", { class: "field", "aria-label": t("programming"), onchange: () => { now.lang = speech.value; show(); } });
  const count = el("span", { class: "thin", role: "status" }, ""), hint = el("span", { class: "thin" }, "");
  const body = el("div", { class: "finder" }, el("div", { class: "tools" }, el("label", { class: "row grow" }, el("span", {}, t("find")), field), group, speech), el("div", { class: "files" }, tree, el("div", { class: "down frame grow" }, list)));
  const win = wm.open({ id: "projects", title: t("projects"), icon: "folder", w: 740, h: Math.min(560, wm.desk.offsetHeight - 6), x: 170, y: 6, body, status: ["", ""] });
  if (win.show) return win; // it was open already
  win.status.replaceChildren(count, hint);
  win.show = (id) => { Object.assign(now, { text: "", lang: "", group: groups.some((g) => g.id === id) ? id : "" }); field.value = ""; show(); };
  win.onclose = () => { near.disconnect(); films.disconnect(); playing.forEach(clearTimeout); nodes.forEach((n) => n.querySelector("video")?.pause()); };
  win.node.addEventListener("keydown", (e) => { // Escape empties the field first, Enter opens the best one, arrows walk over cards and rows
    const here = [...list.querySelectorAll(".card, .line")], cards = here.filter((n) => n.matches(".card")), i = here.indexOf(e.target), typing = e.target === field;
    if (e.key === "Escape" && typing && field.value) { e.stopPropagation(); field.value = now.text = ""; show(); }
    if (e.key === "Enter" && typing) here[0]?.click();
    if (typing ? e.key !== "ArrowDown" : i < 0) return;
    const wide = i >= 0 && i < cards.length ? cards.filter((n) => n.offsetTop === cards[0].offsetTop).length : 1, step = { ArrowDown: wide, ArrowUp: -wide, ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const to = typing ? 0 : i < cards.length && step > 1 ? Math.min(i + step, cards.length) : i + step;
    (to < 0 ? field : here[to])?.focus();
  });
  show();
  if (mouse) field.focus({ preventScroll: true });
  return win;
}

/** Window of a project: banner, text, facts, buttons and pictures. Before its repository is public there is no banner and no link. */
export function openProject(ctx, id) {
  const { wm, t, run, lang, clips } = ctx, p = ctx.project(id);
  if (!p) return null;
  // the entry may name a program and a film, otherwise the ones that belong to the same work are taken
  const work = ctx.works.find((w) => (p.repo ? w.repo === p.repo : w.id === p.id)), app = p.app || work?.app, d = p[lang()];
  const one = clips.find((c) => c.id === p.clip) || clips.find((c) => work && c.work === work.id) || clips.find((c) => ctx.hackathons.find((h) => h.id === c.event)?.repo === p.repo);
  const films = work?.clips ? work.clips.map((x) => clips.find((c) => c.id === x)) : one ? [one] : [], pictures = (work?.photos || []).map((x) => ctx.photos.find((q) => q.id === x));
  let top = null;
  if (p.banner) { // the small picture is there at once, the banner covers it when it has arrived. Without a banner the small picture stays
    const shot = el("img", { class: "large", alt: "", hidden: true }), tries = [p.banner, p.banner.replace(/\.gif$/, ".webp"), p.banner.replace(/\.webp$/, ".gif")].filter((x, i, all) => all.indexOf(x) === i); // a new banner may have the other format
    const next = () => { const x = tries.shift(); if (x) shot.src = x; else shot.remove(); };
    shot.addEventListener("load", () => { shot.hidden = false; });
    shot.addEventListener("error", next);
    if (!navigator.connection?.saveData) next();
    top = el("div", { class: "shot down" }, picture(p), shot);
  }
  const buttons = el("div", { class: "row wrap", style: { marginTop: "8px" } }, p.repo ? el("a", { class: "btn", href: `https://github.com/hapole0n/${p.repo}`, target: "_blank", rel: "noopener" }, img("globe", true), t("openRepo")) : null,
      ctx.has(app) ? el("button", { class: "btn", onclick: () => run(app) }, img("joystick", true), t("runDemo")) : null,
      films.map((c) => el("button", { class: "btn", title: c[lang()], onclick: () => run("clip:" + c.id) }, img("player", true), films.length > 1 ? c.file : t("watch"))));
  const body = el("div", { class: "project pad scroll", style: { height: "100%" } }, top, el("h2", {}, p.name), el("p", {}, d.text),
    d.facts.length ? el("div", { class: "down", style: { padding: "2px" } }, el("table", {}, d.facts.map(([k, v]) => el("tr", {}, el("td", {}, k), el("td", {}, v))))) : null, buttons,
    pictures.length ? el("div", { class: "pair" }, pictures.map((q) => el("figure", {}, el("button", { class: "down", "aria-label": `${t("open")}: ${q[lang()]}`, onclick: () => run("photo:" + q.id) }, el("img", { class: "smooth", src: `assets/photos/${q.id}.webp`, alt: "" })), el("figcaption", {}, q[lang()])))) : null,
    [...new Set(pictures.map(ctx.credit))].filter(Boolean).map((x) => el("p", { class: "credit" }, x)));
  const win = wm.open({ id: "project:" + p.id, title: p.name, icon: p.icon, w: 448, h: wm.small ? undefined : Math.min(!pictures.length ? 410 : p.banner ? 590 : 504, wm.desk.offsetHeight - 6), x: 260, y: 8, body, status: [p.date, p.repo ? "hapole0n/" + p.repo : t("codePrivate")] });
  if (!wm.small && body.isConnected) { // a long text does not push the buttons out of the window: it grows, and on a low screen the picture gets smaller. A window that was open already has a body of its own and keeps its size
    win.node.style.height = Math.min(win.node.offsetHeight + body.scrollHeight - body.clientHeight, wm.desk.offsetHeight - win.node.offsetTop) + "px";
    const low = buttons.offsetTop + buttons.offsetHeight + 8 - body.clientHeight;
    if (top && low > 0) top.style.height = Math.max(96, top.offsetHeight - low) + "px";
  }
  return win;
}
