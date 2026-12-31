// messages.js: writes what appears between the search bar and the table: the results
// count, "Did you mean", example searches, loading, and help when something goes wrong.
// Each function returns a list of page elements. The links are ordinary links such as
// ?q=manthan+logistics, which app.js follows without reloading the page.

import { makeAddress } from "./address.js";
import { isExact, TIER } from "./search.js";
import { titleCase } from "./spelling.js";

export const loadingMessage = () => [make("p", "summary", "Loading companies…")];

export function loadFailedMessage(tryAgain) {
  const button = make("button", "try-again", "Try again");
  button.type = "button";
  button.addEventListener("click", tryAgain);
  return [
    make("p", "no-results", "The company list could not be loaded."),
    make("p", "summary", "Check your internet connection. Anything you typed is still in the box."),
    button,
  ];
}

const NUMBERS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

export const countText = (count) => (count === 1 ? "1 company found" : `${count} companies found`);

// "7 companies found. Did you mean Manthan Logistics? Seven companies share a similar name…"
export function summaryMessage({ results, didYouMean, leftOut }, filters, jumpTo) {
  const line = make("p", "summary", makeCount(results, jumpTo));

  if (didYouMean) {
    const link = makeLink(didYouMean, { text: didYouMean, ...filters });
    line.append(" ", make("span", "strong", "Did you mean ", link, "?"));
  }
  if (leftOut) line.append(" ", ...leftOutNote(leftOut, results, filters));
  if (shareOneName(results)) {
    const count = NUMBERS[results.length] ?? results.length;
    line.append(` ${count} companies share a similar name — compare CIN, state and date below.`);
  }
  return [line];
}

// "Left out “karnataka”. Show only Karnataka?" The link appears if the words are a state.
function leftOutNote(leftOut, results, filters) {
  const note = make("span", "strong", `Left out “${leftOut}”.`);
  const state = results.map(({ company }) => company.state).find((name) => name.toLowerCase() === leftOut);
  if (!state || filters.state) return [note];
  const text = titleCase(results[0].matchedOldName
    ? results[0].company.match.oldName.core.join(" ")
    : results[0].company.match.name.core.join(" "));
  return [note, " ", makeLink(`Show only ${state}`, { ...filters, text, state }), "."];
}

// Plain text, or a dropdown when there are both exact matches and similar names.
function makeCount(results, jumpTo) {
  const exact = results.filter(isExact);
  const similar = results.length - exact.length;
  if (exact.length === 0 || similar === 0) return `${countText(results.length)}.`;

  const formerCount = exact.filter(({ tier }) => tier === TIER.EXACT_OLD_NAME).length;
  const nowCount = exact.length - formerCount;
  let exactText = exact.length === 1 ? "1 exact match" : `${exact.length} exact matches`;
  if (formerCount > 0 && nowCount > 0) {
    exactText += ` (${nowCount} with this name now, ${formerCount} formerly)`;
  }
  const similarText = similar === 1 ? "1 similar name" : `${similar} similar names`;

  const dropdown = document.createElement("details");
  const makeJump = (text, rowIndex) => {
    const button = make("button", "", text);
    button.type = "button";
    button.addEventListener("click", () => {
      dropdown.open = false;
      jumpTo(rowIndex);
    });
    return button;
  };
  dropdown.append(
    make("summary", "", countText(results.length)),
    make("div", "breakdown", makeJump(exactText, 0), makeJump(similarText, exact.length)),
  );
  return dropdown;
}

function shareOneName(results) {
  if (results.length < 2 || results[0].tier === null) return false;
  const names = new Set(results.map(({ company }) => company.match.name.core.join(" ")));
  return names.size === 1;
}

export function emptyMessage(filters) {
  const example = (text) => makeLink(text, { text, ...filters });
  return [make("p", "summary",
    "Try a misspelling: ", example("manthan logistcs"),
    " · a former name: ", example("Everline Foods"),
    " · the end of a CIN: ", example("100411"),
  )];
}

export const tooShortMessage = () => [make("p", "summary", "Type at least 3 characters of the CIN.")];

export const tooGeneralMessage = () => [make("p", "summary",
  "Almost every company has those words. Add a more distinctive part of the name.")];

// waysOut comes from filter.js, and suggestions from spelling.js.
export function noResultsMessage({ text, status, filters, waysOut, suggestions }) {
  const typed = text.trim();
  const shown = typed.length > 80 ? `${typed.slice(0, 80)}…` : typed;
  const where = [filters.state && `in ${filters.state}`, filters.status && `with status ${filters.status}`]
    .filter(Boolean).join(" ");
  const subject = shown ? `No company matches “${shown}”` : "No company found";
  const becauseOfFilters = waysOut.length > 0;
  const headline = make("p", "no-results", `${subject}${becauseOfFilters && where ? ` ${where}` : ""}.`);

  const tips = [];
  for (const { label, count, filters: next } of waysOut) {
    tips.push([makeLink(label, { text, ...next }), ` (${count === 1 ? "1 result" : `${count} results`})`]);
  }
  if (suggestions.length > 0) {
    // These links leave the filters out, so they always lead to results.
    const links = suggestions.flatMap((name, i) => [i > 0 ? " or " : "", makeLink(name, { text: name })]);
    tips.push(["Did you mean ", ...links, "?"]);
  }
  if (status === "cin") {
    tips.push(["Check the number, or type only the last 6 digits of the CIN."]);
    tips.push(["Search by the company name instead."]);
  } else if (typed) {
    tips.push(["Check the spelling, or type only the first word of the name."]);
    tips.push(["Search by CIN. The last 6 digits are enough, for example ", makeLink("100411", { text: "100411" }), "."]);
  }
  return [headline, make("ul", "tips", ...tips.map((tip) => make("li", "", ...tip)))];
}

function makeLink(text, search) {
  const link = make("a", "", text);
  link.href = makeAddress(search);
  return link;
}

function make(tag, className, ...content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...content);
  return element;
}
