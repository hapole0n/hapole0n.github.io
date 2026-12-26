// Answers of the lamp bot, the same sentences as in telegram-lamp-bot (src/lampbot/words.py).
// {name} is filled in by say().
export const ANSWERS = {
  en: {
    on: "{lamp}: on, {level}%",
    off: "{lamp}: off",
    brightness: "{lamp}: {level}%",
    colour: "{lamp}: colour {hex}",
    effect: "{lamp}: {effect}",
    for: " for {time}",
    over: " over {time}",
    planned: "Number {id}: {what}, {when}",
    daily: "every day at {clock}",
    at: "at {clock}",
    in: "in {time}",
    empty_list: "Nothing is planned.",
    cancelled: "Cancelled: {n}",
    no_job: "There is no order number {id}.",
    status: "{lamp}: {state}",
    is_off: "off",
    is_on: "on, {level}%, {hex}",
    e_empty: "Write something, for example: on",
    e_number: "I expected a number instead of: {word}",
    e_range: "Out of range: {word}",
    e_time: "I do not understand the time.",
    e_clock: "There is no such hour: {word}",
    e_hex: "A colour looks like this: #ffb347. This does not: {word}",
    e_twice: "Two orders in one message, or one word twice: {word}",
    e_word: "I do not know the word: {word}",
    e_hint: ". Did you mean: {hint}?",
    e_daily: "Every day at what time? For example: on every day at 7:00",
    e_fade: "Only brightness can change slowly: 10% over 5 minutes",
    e_clause: "Is this 'for {word}' or 'in {word}'?",
    "e_no action": "What should the lamp do? Write help to see examples.",
    effects: {"party": "party", "fire": "fire", "rainbow": "rainbow", "breathe": "breathe", "sunset": "sunset", "sunrise": "sunrise"},
  },
  pl: {
    on: "{lamp}: włączona, {level}%",
    off: "{lamp}: wyłączona",
    brightness: "{lamp}: {level}%",
    colour: "{lamp}: kolor {hex}",
    effect: "{lamp}: {effect}",
    for: " przez {time}",
    over: " w ciągu {time}",
    planned: "Numer {id}: {what}, {when}",
    daily: "codziennie o {clock}",
    at: "o {clock}",
    in: "za {time}",
    empty_list: "Nic nie jest zaplanowane.",
    cancelled: "Anulowane: {n}",
    no_job: "Nie ma zlecenia numer {id}.",
    status: "{lamp}: {state}",
    is_off: "wyłączona",
    is_on: "włączona, {level}%, {hex}",
    e_empty: "Napisz coś, na przykład: włącz",
    e_number: "Zamiast tego powinna być liczba: {word}",
    e_range: "Poza zakresem: {word}",
    e_time: "Nie rozumiem czasu.",
    e_clock: "Nie ma takiej godziny: {word}",
    e_hex: "Kolor wygląda tak: #ffb347. To nie jest kolor: {word}",
    e_twice: "Dwa polecenia w jednej wiadomości albo dwa razy to samo: {word}",
    e_word: "Nie znam słowa: {word}",
    e_hint: ". Może chodziło o: {hint}?",
    e_daily: "Codziennie o której? Na przykład: włącz codziennie o 7:00",
    e_fade: "Powoli zmienia się tylko jasność: 10% przez 5 minut",
    e_clause: "Czy to znaczy 'na {word}', czy 'za {word}'?",
    "e_no action": "Co ma zrobić lampa? Napisz pomoc, a pokażę przykłady.",
    effects: {"party": "impreza", "fire": "ogień", "rainbow": "tęcza", "breathe": "oddech", "sunset": "zachód słońca", "sunrise": "wschód słońca"},
  },
};

export const say = (language, key, values = {}) => ANSWERS[language][key].replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");

/** 7200 to "2 h", 90 to "1 min 30 s". */
export function span(seconds) {
  let rest = Math.round(seconds);
  const out = [];
  for (const [size, unit] of [[3600, "h"], [60, "min"], [1, "s"]]) if (rest >= size) { out.push(`${Math.floor(rest / size)} ${unit}`); rest %= size; }
  return out.join(" ") || "0 s";
}
