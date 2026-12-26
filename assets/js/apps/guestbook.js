// Guest book: reads approved entries from GitHub, opens the form there for a new one.
import { el, img } from "../wm.js";
import { LIST, LONGEST, entries, formUrl } from "../core/guests.js";

let kept = null; // one request in a visit is enough

export function openGuestbook(ctx) {
  const { wm, t } = ctx, words = t("guests"), book = el("div", { class: "book-page", role: "status" }, el("p", { class: "quiet" }, words.loading));
  const text = el("textarea", { class: "field area", maxlength: String(LONGEST), placeholder: words.write, "aria-label": words.write, rows: "3" }), left = el("span", { class: "small" }, "");
  const count = () => { left.textContent = `${text.value.length} / ${LONGEST}`; };
  text.addEventListener("input", count);
  count();
  const sign = el("button", { class: "btn", onclick: () => window.open(formUrl(text.value), "_blank", "noopener") }, img("guests", true), words.sign);
  const win = wm.open({ id: "guestbook", title: t("guestbook"), icon: "guests", w: 430, h: Math.min(410, wm.desk.offsetHeight - 6), x: 230, y: 24, status: ["", words.how],
    body: el("div", { class: "guests" }, el("div", { class: "down scroll frame grow" }, book), text, el("p", { class: "open" }, words.open), el("div", { class: "row" }, sign, el("span", { class: "grow" }), left)) });
  const show = (list) => {
    win.status.firstChild.textContent = words.count(list.length);
    book.replaceChildren(...(list.length ? list.map((e) => el("article", {}, el("p", {}, e.message), el("footer", {}, el("b", {}, e.name), e.town ? `, ${e.town}` : "", el("time", {}, e.date)))) : [el("p", { class: "quiet" }, words.empty)]));
  };
  const read = async () => {
    try {
      if (!kept) {
        const r = await fetch(LIST, { headers: { accept: "application/vnd.github+json" }, signal: AbortSignal.timeout?.(8000) });
        if (!r.ok) throw new Error(String(r.status));
        kept = entries(await r.json());
      }
      show(kept);
    } catch {
      win.status.firstChild.textContent = words.count(0);
      book.replaceChildren(el("p", { class: "quiet" }, words.offline), el("p", {}, el("button", { class: "btn", onclick: read }, words.retry)));
    }
  };
  read();
  win.test = { state: () => ({ text: book.textContent, items: book.querySelectorAll("article").length }), forget: () => { kept = null; return read(); } };
  return win;
}
