// spelling.js: corrects typing mistakes, one word at a time.
//
// The idea: collect every word used in the company names (the "vocabulary").
// A typed word that is in the vocabulary, or starts a word in it, is left alone.
// Any other word is a likely typo, so it is swapped for the closest vocabulary word.

import { splitName } from "./normalise.js";

export function makeVocabulary(companies) {
  const words = new Set();
  for (const { match } of companies) {
    for (const name of [match.name, match.oldName]) {
      if (name) name.full.split(" ").forEach((word) => words.add(word));
    }
  }
  return [...words];
}

// ["manthan", "logistcs"] -> ["manthan", "logistics"]
export function correctWords(typedWords, vocabulary) {
  return joinSplitWords(typedWords, vocabulary).map((word) => closestWord(word, vocabulary));
}

// "blue peak" -> "bluepeak", "health care" -> "healthcare"
function joinSplitWords(words, vocabulary) {
  const joined = [];
  for (const word of words) {
    const together = joined.length > 0 ? joined.at(-1) + word : "";
    if (vocabulary.includes(together)) joined[joined.length - 1] = together;
    else joined.push(word);
  }
  return joined;
}

function closestWord(typed, vocabulary) {
  if (vocabulary.some((word) => word.startsWith(typed))) return typed;

  let best = typed; // stays as typed when nothing is close enough
  let bestScore = Infinity;
  for (const word of vocabulary) {
    const { whole, start } = countMistakes(typed, word);
    const mistakes = Math.min(whole, start);
    const score = whole <= start ? whole : start + 0.5; // prefer whole words over beginnings
    if (mistakes <= allowedMistakes(typed) && score < bestScore) {
      best = word;
      bestScore = score;
    }
  }
  return best;
}

// Short words get less slack: "India" and "Infra" are only 2 letters apart.
function allowedMistakes(word) {
  if (word.length < 4 || word.length > 30) return 0;
  return word.length < 8 ? 1 : 2;
}

// Counts the mistakes between two words. A mistake is one letter missing, extra or
// wrong, or two neighbouring letters swapped.
// whole: compared with all of `target`.
// start: compared with the beginning of `target` that fits best, for unfinished words.
export function countMistakes(typed, target) {
  // table[i][j] = mistakes between the first i typed letters and the first j target letters
  const table = [Array.from({ length: target.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= typed.length; i++) {
    table[i] = [i];
    for (let j = 1; j <= target.length; j++) {
      const wrong = typed[i - 1] === target[j - 1] ? 0 : 1;
      table[i][j] = Math.min(
        table[i - 1][j] + 1, // extra letter typed
        table[i][j - 1] + 1, // letter missing
        table[i - 1][j - 1] + wrong,
      );
      const swapped = i > 1 && j > 1 && typed[i - 1] === target[j - 2] && typed[i - 2] === target[j - 1];
      if (swapped) table[i][j] = Math.min(table[i][j], table[i - 2][j - 2] + 1);
    }
  }
  const lastRow = table[typed.length];
  return { whole: lastRow[target.length], start: Math.min(...lastRow) };
}

// Every different company name, current and former, without "Private Limited" and so on.
export function listNames(companies) {
  const names = new Set();
  for (const { match } of companies) {
    names.add(match.name.core.join(" "));
    if (match.oldName) names.add(match.oldName.core.join(" "));
  }
  return [...names];
}

// Looks for a complete company name inside a longer search.
// ["manthan", "logistics", "karnataka"] -> { core: ["manthan", "logistics"], leftOut: ["karnataka"] }
export function findNameInside(core, names) {
  for (let length = core.length - 1; length >= 2; length--) {
    for (let start = 0; start + length <= core.length; start++) {
      const part = core.slice(start, start + length);
      if (names.includes(part.join(" "))) {
        return { core: part, leftOut: [...core.slice(0, start), ...core.slice(start + length)] };
      }
    }
  }
  return null;
}

// Compares the whole search with whole names, for mistakes that word-by-word correction
// misses, such as "manthanlogistics" or "blue peek software".
// Returns null when nothing is close, or when two names are equally close.
export function closestName(typed, candidates) {
  if (typed.length < 6) return null;
  const [best, second] = rankByMistakes(typed, candidates);
  const allowed = Math.max(2, typed.length * 0.2);
  if (!best || best.mistakes > allowed || best.mistakes === second?.mistakes) return null;
  return best.name;
}

// Used when a search finds nothing at all: up to 3 real names that look a bit like it.
// Much more forgiving than closestName, because these are only suggestions.
export function suggestNames(companies, text) {
  const typed = splitName(text).core.join(" ");
  if (typed === "") return [];
  return rankByMistakes(typed, listNames(companies))
    .filter(({ mistakes }) => mistakes <= typed.length * 0.4)
    .slice(0, 3)
    .map(({ name }) => titleCase(name));
}

function rankByMistakes(typed, names) {
  if (typed.length > 60) return []; // much longer than any real name
  return names
    .map((name) => ({ name, mistakes: countMistakes(typed, name).whole }))
    .sort((a, b) => a.mistakes - b.mistakes);
}

// "harbourly electrical" -> "harbourly electricals", when only one word fits
export function finishWords(words, vocabulary) {
  return words.map((typed) => {
    if (vocabulary.includes(typed)) return typed;
    const endings = vocabulary.filter((word) => word.startsWith(typed));
    return endings.length === 1 ? endings[0] : typed;
  });
}

export function titleCase(text) {
  return text.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}
