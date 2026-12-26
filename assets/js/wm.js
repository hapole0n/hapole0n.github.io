// Windows, task bar buttons and the start menu.
export const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "style") Object.assign(n.style, v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid !== undefined && kid !== null && kid !== false) n.append(kid);
  return n;
};
export const iconUrl = (name, small) => `assets/icons/${name}${small ? "-16" : ""}.png`;
export const img = (name, small) => el("img", { src: iconUrl(name, small), alt: "", draggable: "false" });

export class Manager {
  constructor(root, desk, tasks) {
    Object.assign(this, { root, desk, tasks, wins: [], z: 10, active: null });
    desk.addEventListener("pointerdown", (e) => { if (e.target === desk) this.focus(null); });
  }

  get scale() { return this.root.getBoundingClientRect().width / this.root.offsetWidth || 1; }
  get small() { return this.root.offsetWidth < 640; }

  /** Pointer position inside an element, in its own pixels, whatever the zoom is. */
  local(e, node) {
    const r = node.getBoundingClientRect();
    return [(e.clientX - r.left) * (node.width || node.offsetWidth) / r.width, (e.clientY - r.top) * (node.height || node.offsetHeight) / r.height];
  }

  open({ id, title, icon = "folder", w = 360, h, x, y, menu, status, body, fixed = false, onclose, full = false }) {
    const old = this.wins.find((v) => v.id === id);
    if (old) { old.node.classList.remove("hidden"); this.focus(old); return old; }
    const win = { id, title, icon, onclose };
    const head = el("header", {}, img(icon, true), el("span", {}, title),
      el("button", { class: "up b-min", "aria-label": "minimise", onclick: () => this.minimise(win) }),
      el("button", { class: "up b-max", "aria-label": "maximise", onclick: () => win.node.classList.toggle("full") }),
      el("button", { class: "up b-x", "aria-label": "close", onclick: () => this.close(win) }));
    win.body = el("div", { class: "body" }, body);
    win.node = el("section", { class: "win" + (fixed ? " fixed" : ""), role: "dialog", "aria-label": title, tabindex: "-1" }, head);
    if (menu) win.node.append(el("nav", { class: "menu" }, menu.map(([t, f]) => el("button", { onclick: f }, t))));
    win.node.append(win.body);
    if (status) { win.status = el("div", { class: "status" }, status.map((t) => el("span", { class: "thin" }, t))); win.node.append(win.status); }
    const grip = el("div", { class: "grip" });
    win.node.append(grip);
    const dw = this.desk.offsetWidth, dh = this.desk.offsetHeight;
    win.node.style.width = Math.min(w, dw) + "px";
    if (h) win.node.style.height = Math.min(h, dh) + "px";
    this.desk.append(win.node);
    if (this.small && !fixed || full) win.node.classList.add("full");
    const hh = win.node.offsetHeight, n = this.wins.length % 6;
    win.node.style.left = Math.round(Math.max(0, Math.min(x ?? 150 + n * 22, dw - win.node.offsetWidth))) + "px";
    win.node.style.top = Math.round(Math.max(0, Math.min(y ?? 14 + n * 20, dh - hh))) + "px";
    win.task = el("button", { class: "task up", onclick: () => (this.active === win && !win.node.classList.contains("hidden") ? this.minimise(win) : (win.node.classList.remove("hidden"), this.focus(win))) },
      img(icon, true), el("span", {}, title));
    this.tasks.append(win.task);
    this.wins.push(win);
    win.node.addEventListener("pointerdown", () => this.focus(win), true);
    this.drag(head, win, (dx, dy, s) => {
      if (win.node.classList.contains("full")) return;
      win.node.style.left = Math.round(Math.max(40 - win.node.offsetWidth, Math.min(s.x + dx, this.desk.offsetWidth - 40))) + "px";
      win.node.style.top = Math.round(Math.max(0, Math.min(s.y + dy, this.desk.offsetHeight - 18))) + "px";
    });
    head.addEventListener("dblclick", (e) => { if (!fixed && !e.target.closest("button")) win.node.classList.toggle("full"); });
    this.drag(grip, win, (dx, dy, s) => {
      win.node.style.width = Math.round(Math.max(180, s.w + dx)) + "px";
      win.node.style.height = Math.round(Math.max(90, s.h + dy)) + "px";
    });
    this.focus(win);
    return win;
  }

  drag(handle, win, move) {
    handle.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button")) return;
      const k = this.scale, n = win.node, s = { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight };
      handle.setPointerCapture(e.pointerId);
      const go = (v) => move((v.clientX - e.clientX) / k, (v.clientY - e.clientY) / k, s);
      const stop = () => { handle.removeEventListener("pointermove", go); };
      handle.addEventListener("pointermove", go);
      handle.addEventListener("pointerup", stop, { once: true });
      handle.addEventListener("pointercancel", stop, { once: true });
    });
  }

  focus(win) {
    this.active = win;
    for (const w of this.wins) {
      w.node.classList.toggle("active", w === win);
      w.task.classList.toggle("on", w === win);
    }
    if (win) win.node.style.zIndex = ++this.z;
  }

  minimise(win) {
    win.node.classList.add("hidden");
    const rest = this.wins.filter((w) => !w.node.classList.contains("hidden")).sort((a, b) => b.node.style.zIndex - a.node.style.zIndex);
    this.focus(rest[0] || null);
  }

  close(win) {
    win.onclose?.();
    win.node.remove();
    win.task.remove();
    this.wins = this.wins.filter((w) => w !== win);
    const rest = this.wins.filter((w) => !w.node.classList.contains("hidden")).sort((a, b) => b.node.style.zIndex - a.node.style.zIndex);
    this.focus(rest[0] || null);
  }

  closeAll() { for (const w of [...this.wins]) this.close(w); }
  visible(win) { return !document.hidden && !win.node.classList.contains("hidden"); }
}
