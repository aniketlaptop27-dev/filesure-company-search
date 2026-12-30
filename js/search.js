// search.js: finds the companies that match what was typed, best match first.
// No typo tolerance yet.

import { splitName, normaliseCin } from "./normalise.js";

// Lower number = higher in the list.
export const TIER = {
  EXACT_CIN: 1,
  PARTIAL_CIN: 2,
  EXACT_NAME: 3,
  EXACT_OLD_NAME: 4,
  NAME_STARTS: 5,
  NAME_CONTAINS: 6,
  OLD_NAME_CONTAINS: 7,
};

const MIN_CIN_LENGTH = 3;

// Returns { status, results }.
// status: "empty", "too-short" (1-2 characters of a CIN),
//         "too-general" (only words like "private limited"), or "done".
// results: a list of { company, tier }.
export function searchCompanies(companies, text) {
  const words = splitName(text);
  if (text.trim() === "") return { status: "empty", results: [] };

  if (looksLikeCin(text)) {
    const typed = normaliseCin(text);
    if (typed.length < MIN_CIN_LENGTH) return { status: "too-short", results: [] };
    return rank(companies, (company) => cinTier(company, typed), words);
  }

  if (words.full === "") return { status: "done", results: [] }; // only symbols
  if (words.core.length === 0) return { status: "too-general", results: [] };

  const query = { ...words, core: dropUnfinishedLegalWord(words.core) };
  return rank(companies, (company) => nameTier(company, query), query);
}

// A CIN has digits, and never more than 3 letters in a row (like "PTC").
function looksLikeCin(text) {
  return /\d/.test(text) && !/[a-z]{4}/i.test(text);
}

function cinTier({ match }, typed) {
  if (match.cin === typed) return TIER.EXACT_CIN;
  if (match.cin.startsWith(typed) || match.cin.endsWith(typed)) return TIER.PARTIAL_CIN;
  return null;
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
function containsQuery(name, query) {
  const nameWords = name.full.split(" ");
  return query.core.every((typed) => nameWords.some((word) => word.startsWith(typed)));
}

// Results update while typing, so "manthan logistics pv" is on its way to "pvt ltd".
// Ignore that unfinished word once there are two real words to search with.
function dropUnfinishedLegalWord(core) {
  const last = core.at(-1);
  const unfinished = ["private", "pvt", "limited", "ltd", "india"].some((word) => word.startsWith(last));
  return core.length > 2 && unfinished ? core.slice(0, -1) : core;
}

function hasEnding({ legal }) {
  return legal.includes("private") || legal.includes("limited");
}

function withoutEnding(full) {
  return full.replace(/( private)?( limited)?$/, "");
}

// Best tier first, then the closest legal ending, then the oldest company.
function rank(companies, getTier, query) {
  const results = [];
  for (const company of companies) {
    const tier = getTier(company);
    if (tier !== null) results.push({ company, tier });
  }
  results.sort((a, b) =>
    a.tier - b.tier ||
    endingDistance(a, query) - endingDistance(b, query) ||
    a.company.incorporated.localeCompare(b.company.incorporated)
  );
  return { status: "done", results };
}

// 0 = the ending matches what was typed. An "India" mismatch matters more than a
// "Private" one. With no ending typed, assume Private Limited, the most common kind.
function endingDistance({ company, tier }, query) {
  const matchedOldName = tier === TIER.EXACT_OLD_NAME || tier === TIER.OLD_NAME_CONTAINS;
  const { legal } = matchedOldName ? company.match.oldName : company.match.name;
  const wantsPrivate = hasEnding(query) ? query.legal.includes("private") : true;
  const indiaDiffers = legal.includes("india") !== query.legal.includes("india");
  const privateDiffers = legal.includes("private") !== wantsPrivate;
  return (indiaDiffers ? 2 : 0) + (privateDiffers ? 1 : 0);
}
