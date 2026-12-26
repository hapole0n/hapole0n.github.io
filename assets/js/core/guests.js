// The guest book: entries are issues of the repository. Only entries with the label "approved" are shown, and only the owner can give it.

const REPO = "hapole0n/hapole0n.github.io";
export const LIST = `https://api.github.com/repos/${REPO}/issues?labels=guestbook,approved&state=all&per_page=50`;
export const LONGEST = 400;

/** Address of the form on GitHub with the text already in it. */
export const formUrl = (message) => `https://github.com/${REPO}/issues/new?` + new URLSearchParams({ template: "guestbook.yml", title: "Guest book", message: message.trim().slice(0, LONGEST) });

const field = (body, name) => {
  const m = new RegExp(`^### ${name}[ \\t]*\\r?\\n([\\s\\S]*?)(?=^### |$(?![\\s\\S]))`, "m").exec(body);
  const text = m ? m[1].trim() : "";
  return text === "_No response_" ? "" : text;
};

/** Text without pictures, comments, control characters and long empty stretches. The window shows it as text, never as HTML. */
export function clean(text, longest = LONGEST) {
  const plain = text.replace(/<!--[\s\S]*?(-->|$)/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/<img[^>]*>/gi, "")
    .replace(/\r/g, "").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  const letters = [...plain];
  return letters.length > longest ? letters.slice(0, longest).join("").trimEnd() + "..." : plain;
}

/** Answer of GitHub to a list of { name, date, message, town }, newest first. Checks the labels again and leaves out everything else. */
export function entries(issues) {
  if (!Array.isArray(issues)) return [];
  const labels = (i) => (i.labels || []).map((l) => (typeof l === "string" ? l : l.name));
  return issues.filter((i) => i && !i.pull_request && labels(i).includes("approved") && labels(i).includes("guestbook")).map((i) => {
    const body = String(i.body || "");
    return { name: clean(String(i.user?.login || "?"), 40), date: String(i.created_at || "").slice(0, 10), message: clean(field(body, "Message") || (body.includes("### ") ? "" : body)), town: clean(field(body, "Town"), 40).replace(/\n/g, " ") };
  }).filter((e) => e.message).sort((a, b) => (a.date < b.date ? 1 : -1));
}
