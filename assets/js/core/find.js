// Search and filters of the window "Projects", without a window, so that they can be tested in node.

/** Small letters without accents, only words: "Łódź, CAN-bus" becomes "lodz can bus". */
export const plain = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9+#]+/g, " ").trim();

const known = new WeakMap();
/** The texts of a project with their weights: the name counts most, a word somewhere in the description least. Both languages, whatever the page speaks. */
function texts(p, groups) {
  if (!known.has(p)) {
    const g = groups.find((x) => x.id === p.group), all = (l) => [p[l].text, p[l].number || "", ...p[l].facts.flat()].join(" ");
    known.set(p, [[10, `${p.name} ${p.repo}`], [6, [...p.langs, ...p.tags].join(" ")], [4, `${p.en.line} ${p.pl.line} ${g ? g.en + " " + g.pl : ""}`], [1, `${all("en")} ${all("pl")}`]].map(([weight, text]) => [weight, ` ${plain(text)} `]));
  }
  return known.get(p);
}

/** How well a project fits the words, 0 when one of them is missing. A whole word is worth more than a beginning, the middle of a word counts from three letters on. */
export function score(p, words, groups) {
  let sum = 0;
  for (const w of words) {
    const best = Math.max(...texts(p, groups).map(([weight, text]) => weight * (text.includes(` ${w} `) ? 3 : text.includes(` ${w}`) ? 2 : w.length > 2 && text.includes(w) ? 1 : 0)));
    if (!best) return 0;
    sum += best;
  }
  return sum;
}

/** Projects that fit all three, in the order of the list, with a text the best ones first. */
export function find(list, { text = "", group = "", lang = "" }, groups) {
  const words = plain(text).split(" ").filter(Boolean), rest = list.filter((p) => (!group || p.group === group) && (!lang || p.langs.includes(lang)));
  if (!words.length) return plain(text) === "" && text.trim() ? [] : rest;
  return rest.map((p) => [score(p, words, groups), p]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).map(([, p]) => p);
}

/** Languages of the projects, the most frequent first: [["Python", 12], ["C", 4]]. */
export function languages(list) {
  const n = new Map();
  for (const l of list.flatMap((p) => p.langs)) n.set(l, (n.get(l) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
