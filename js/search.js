// search.js: finds the companies that match what was typed, best match first.

import { splitName, normaliseCin, withoutCinLabel } from "./normalise.js";
import {
  makeVocabulary, listNames, correctWords, findNameInside, closestName, finishWords, countMistakes, titleCase,
} from "./spelling.js";

// Lower number = higher in the list.
export const TIER = {
  EXACT_CIN: 1,
  PARTIAL_CIN: 2,
  EXACT_NAME: 3,
  EXACT_OLD_NAME: 4,
  NAME_STARTS: 5,
  NAME_CONTAINS: 6,
  CLOSE_NAME: 7, // only after correcting a spelling mistake
  OLD_NAME_CONTAINS: 8,
  CLOSE_CIN: 9, // a CIN with a mistake in it. Never mixed with the tiers above.
};

const EXACT_TIERS = [TIER.EXACT_CIN, TIER.EXACT_NAME, TIER.EXACT_OLD_NAME];
const OLD_NAME_TIERS = [TIER.EXACT_OLD_NAME, TIER.OLD_NAME_CONTAINS];
const MIN_CIN_LENGTH = 3;
const MIN_CLOSE_CIN_LENGTH = 10; // shorter numbers would be close to several companies

export const isExact = ({ tier }) => EXACT_TIERS.includes(tier);

// Prepares the word list once, then returns the search function:
//   const search = createSearch(companies);
//   search("manthan logistcs") -> { status, results, words, didYouMean, leftOut }
//
// status: "empty", "too-short" (1-2 characters of a CIN), "too-general" (only words
//         like "private limited"), "cin" (searched by CIN) or "name" (searched by name)
// results: a list of { company, tier, matchedOldName }
// words: the words that matched, for highlighting
// didYouMean: the corrected name or CIN, or null if nothing needed correcting
// leftOut: extra words that were ignored, such as "karnataka" in "manthan logistics karnataka"
export function createSearch(companies) {
  const vocabulary = makeVocabulary(companies);
  const names = listNames(companies);

  return function search(text) {
    const answer = (status, extra) => ({ status, results: [], words: [], didYouMean: null, leftOut: "", ...extra });

    if (text.trim() === "") return answer("empty");

    if (looksLikeCin(text)) {
      const typed = normaliseCin(text);
      if (typed.length < MIN_CIN_LENGTH) return answer("too-short");
      const results = rank(companies, (company) => cinTier(company, typed));
      return answer("cin", results.length > 0 ? { results } : closestCins(companies, typed));
    }

    const { query, misspelt } = prepareQuery(text, vocabulary);
    const answerByName = (used, wasMisspelt, leftOut = "") => answer("name", {
      results: rank(companies, (company) => nameTier(company, used), used, wasMisspelt),
      words: [...used.core, ...used.legal],
      didYouMean: wasMisspelt ? titleCase(finishWords(used.core, vocabulary).join(" ")) : null,
      leftOut,
    });
    if (query.full === "") return answer("name"); // only symbols
    if (query.core.length === 0) return answer("too-general");

    const found = answerByName(query, misspelt);
    if (found.results.length > 0) return found;
    // "pri" matches no company's own name, but it is the start of "private".
    if (query.onlyLegalStart) return answer("too-general");

    // Nothing yet. Is there a complete company name with extra words around it?
    const inside = findNameInside(query.core, names);
    if (inside) {
      const nameWasMisspelt = misspelt && inside.core.some((word) => !splitName(text).core.includes(word));
      return answerByName(useName(inside.core, query), nameWasMisspelt, inside.leftOut.join(" "));
    }

    // Still nothing. If a word isn't one we know, is the whole search close to one name?
    const typed = splitName(text).core;
    const hasUnknownWord = typed.some((word) => !vocabulary.includes(word));
    const close = hasUnknownWord ? closestName(typed.join(" "), [...names, ...vocabulary]) : null;
    return close ? answerByName(useName(close.split(" "), query), true) : found;
  };
}

// The same search, but with a different main name.
function useName(core, { legal }) {
  return { ...splitName([...core, ...legal].join(" ")), core };
}

// Cleans up the typed text and corrects its spelling.
function prepareQuery(text, vocabulary) {
  const typed = splitName(text);
  if (typed.full === "") return { query: typed, misspelt: false };

  const query = splitName(correctWords(typed.full.split(" "), vocabulary).join(" "));
  // A slip in "private limited" is fixed quietly. Only a slip in the main name counts.
  const misspelt = query.core.some((word) => !typed.core.includes(word));
  const core = dropUnfinishedLegalWord(query.core);
  const onlyLegalStart = core.length === 1 && startsLegalWord(core[0]);
  return { query: { ...query, core, onlyLegalStart }, misspelt };
}

// A CIN has digits, and never more than 3 letters in a row (like "PTC"). A long number
// still counts if a slip such as "I" for "1" puts 4 letters together.
function looksLikeCin(text) {
  const number = withoutCinLabel(text);
  const digits = number.replace(/\D/g, "").length;
  return digits > 0 && (digits >= 8 || !/[a-z]{4}/i.test(number));
}

function cinTier({ match }, typed) {
  if (match.cin === typed) return TIER.EXACT_CIN;
  if (match.cin.startsWith(typed) || match.cin.endsWith(typed)) return TIER.PARTIAL_CIN;
  // "91543..." with the first letter left off
  if (typed.length >= 5 && match.cin.slice(1).startsWith(typed)) return TIER.PARTIAL_CIN;
  return null;
}

// For a CIN that matches nothing: the companies with the fewest mistakes, up to 2.
function closestCins(companies, typed) {
  if (typed.length < MIN_CLOSE_CIN_LENGTH) return {};
  const read = fixLookalikes(typed);
  const scored = companies.map((company) => {
    const cin = fixLookalikes(company.match.cin);
    // Compare with the start and the end, because people also type part of a CIN.
    const start = countMistakes(read, cin).start;
    const end = countMistakes(reverse(read), reverse(cin)).start;
    return { company, mistakes: Math.min(start, end) };
  });
  const fewest = Math.min(...scored.map(({ mistakes }) => mistakes));
  if (fewest > 2) return {};

  const closest = scored.filter(({ mistakes }) => mistakes === fewest).map(({ company }) => company);
  return {
    results: rank(closest, () => TIER.CLOSE_CIN),
    didYouMean: closest.length === 1 ? closest[0].cin : null,
  };
}

// The letter O is often typed for zero, and I or L for one.
function fixLookalikes(cin) {
  return cin.replace(/O/g, "0").replace(/[IL]/g, "1");
}

function reverse(text) {
  return [...text].reverse().join("");
}

function nameTier({ match }, query) {
  if (isSameName(match.name, query)) return TIER.EXACT_NAME;
  if (match.oldName && isSameName(match.oldName, query)) return TIER.EXACT_OLD_NAME;
  if (startsWithQuery(match.name, query)) return TIER.NAME_STARTS;
  if (containsQuery(match.name, query)) return TIER.NAME_CONTAINS;
  if (match.oldName && containsQuery(match.oldName, query)) return TIER.OLD_NAME_CONTAINS;
  return null;
}

// If the person left off "Private Limited", leave it off the company name too,
// so "everline foods" counts as the same name as "Everline Foods Pvt Ltd".
function isSameName(name, query) {
  if (hasEnding(query)) return name.full === query.full;
  return withoutEnding(name.full) === query.full;
}

function startsWithQuery(name, query) {
  return name.full.startsWith(query.full) || name.core.join(" ").startsWith(query.core.join(" "));
}

// Every typed word must be the start of some word in the name, in any order.
// A lone "p" is only compared with the main name. Otherwise it would match "Private"
// and list almost every company.
function containsQuery(name, query) {
  const nameWords = query.onlyLegalStart ? name.core : name.full.split(" ");
  return query.core.every((typed) => nameWords.some((word) => word.startsWith(typed)));
}

// Results update while typing, so "manthan logistics pv" is on its way to "pvt ltd".
// Ignore that unfinished word once there are two real words to search with.
function dropUnfinishedLegalWord(core) {
  return core.length > 2 && startsLegalWord(core.at(-1)) ? core.slice(0, -1) : core;
}

function startsLegalWord(typed) {
  return ["private", "pvt", "limited", "ltd", "india"].some((word) => word.startsWith(typed));
}

function hasEnding({ legal }) {
  return legal.includes("private") || legal.includes("limited");
}

function withoutEnding(full) {
  return full.replace(/( private)?( limited)?$/, "");
}

// Best tier first, then the better match within that tier, then the closest legal
// ending, then the oldest company.
function rank(companies, getTier, query = null, misspelt = false) {
  const results = [];
  for (const company of companies) {
    const matchTier = getTier(company);
    if (matchTier === null) continue;

    const matchedOldName = OLD_NAME_TIERS.includes(matchTier);
    let tier = matchTier;
    if (misspelt) tier = matchedOldName ? TIER.OLD_NAME_CONTAINS : TIER.CLOSE_NAME;

    const distance = query ? endingDistance(company, matchedOldName, query) : 0;
    results.push({ company, tier, matchTier, distance, matchedOldName });
  }
  return results.sort((a, b) =>
    a.tier - b.tier ||
    a.matchTier - b.matchTier ||
    a.distance - b.distance ||
    a.company.incorporated.localeCompare(b.company.incorporated)
  );
}

// 0 = the ending matches what was typed. An "India" mismatch matters more than a
// "Private" one. With no ending typed, assume Private Limited, the most common kind.
function endingDistance({ match }, matchedOldName, query) {
  const { legal } = matchedOldName ? match.oldName : match.name;
  const wantsPrivate = hasEnding(query) ? query.legal.includes("private") : true;
  const indiaDiffers = legal.includes("india") !== query.legal.includes("india");
  const privateDiffers = legal.includes("private") !== wantsPrivate;
  return (indiaDiffers ? 2 : 0) + (privateDiffers ? 1 : 0);
}
