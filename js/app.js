// app.js: connects the page to the other parts.
// Every change follows the same path: read the form -> search -> filter -> draw.

import { loadCompanies } from "./load.js";
import { createSearch } from "./search.js";
import { applyFilters, listAll, waysToGetResults } from "./filter.js";
import { suggestNames } from "./spelling.js";
import { renderTable } from "./render.js";
import { readAddress, makeAddress } from "./address.js";
import { setUpKeyboard } from "./keyboard.js";
import {
  countText, summaryMessage, emptyMessage, tooShortMessage, tooGeneralMessage, noResultsMessage,
  loadingMessage, loadFailedMessage,
} from "./messages.js";

const ANNOUNCE_DELAY = 700; // milliseconds without typing before a screen reader speaks

const find = (selector) => document.querySelector(selector);
const form = find("#search-form");
const input = find("#search-input");
const stateSelect = find("#state-filter");
const statusSelect = find("#status-filter");
const message = find("#message");
const announcement = find("#announcement");
const table = find("#results");

// ---- Starting: load the list, or offer to try again ----

let loadState = "loading"; // then "ready" or "failed"

async function start() {
  loadState = "loading";
  message.replaceChildren(...loadingMessage());
  announcement.textContent = "Loading companies.";
  try {
    const companies = await loadCompanies("data/companies.csv");
    startSearching(companies);
    loadState = "ready";
  } catch (error) {
    console.error(error);
    loadState = "failed";
    message.replaceChildren(...loadFailedMessage(start));
    announcement.textContent = "The company list could not be loaded. Use the Try again button.";
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (loadState === "failed") start(); // pressing Search is another way to try again
});

// Show a shared search in the box straight away, before the list has loaded.
if (!input.value) input.value = cutToFit(readAddress(location.search).text);
setUpKeyboard(input);
start();

// ---- Searching, once the list has loaded ----

function startSearching(companies) {
  const search = createSearch(companies);

  function update() {
    const text = input.value;
    const filters = { state: stateSelect.value, status: statusSelect.value };
    const found = search(text);
    const browsing = found.status === "empty" && (filters.state || filters.status);
    const beforeFilters = browsing ? listAll(companies) : found.results;
    const results = applyFilters(beforeFilters, filters);

    let content;
    let spoken; // a short version for screen readers
    if (results.length > 0) {
      content = summaryMessage({ ...found, results }, filters, jumpTo);
      spoken = `${countText(results.length)}.`;
      if (found.didYouMean) spoken += ` Did you mean ${found.didYouMean}?`;
      if (found.leftOut) spoken += ` Left out ${found.leftOut}.`;
    } else if (found.status === "empty" && !browsing) {
      content = emptyMessage(filters);
      spoken = `Ready to search ${companies.length} companies.`;
    } else if (found.status === "too-short" || found.status === "too-general") {
      content = found.status === "too-short" ? tooShortMessage() : tooGeneralMessage();
      spoken = content[0].textContent;
    } else {
      content = noResultsMessage({
        text,
        status: found.status,
        filters,
        waysOut: waysToGetResults(beforeFilters, filters),
        suggestions: suggestionsFor(found, text),
      });
      spoken = `${content[0].textContent} Suggestions are listed below the search bar.`;
    }

    message.replaceChildren(...content);
    renderTable(table, results, found.words);
    announceSoon(spoken);
    history.replaceState(null, "", makeAddress({ text, ...filters }));
  }

  // Names to offer when nothing is found. If the spelling was corrected but the filters
  // hid every result, offer the corrected name. If the search itself found nothing,
  // offer names that look similar.
  function suggestionsFor(found, text) {
    if (found.didYouMean && found.results.length > 0) return [found.didYouMean];
    if (found.status === "name" && found.results.length === 0) return suggestNames(companies, text);
    return [];
  }

  function showAddress() {
    const { text, state, status } = readAddress(location.search);
    input.value = cutToFit(text);
    setSelect(stateSelect, state);
    setSelect(statusSelect, status);
    update();
  }

  find("#company-count").textContent = companies.length;
  fillSelect(stateSelect, companies.map((company) => company.state));
  fillSelect(statusSelect, companies.map((company) => company.status));

  input.addEventListener("input", update);
  stateSelect.addEventListener("change", update);
  statusSelect.addEventListener("change", update);
  form.addEventListener("submit", () => {
    update();
    // On a phone, close the keyboard to show the results. On a computer, stay in the box.
    if (matchMedia("(pointer: coarse)").matches) input.blur();
  });

  // Links such as "Did you mean" change the search without reloading the page.
  message.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    history.pushState(null, "", link.href);
    showAddress();
  });
  window.addEventListener("popstate", showAddress); // the browser's Back button

  // The box may have been changed while the list was loading, so it wins over the address.
  history.replaceState(null, "", makeAddress({ ...readAddress(location.search), text: input.value }));
  showAddress();
}

// ---- Small helpers ----

// Waits for a pause in typing, so a screen reader isn't interrupted on every letter.
let announceTimer;
function announceSoon(text) {
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { announcement.textContent = text; }, ANNOUNCE_DELAY);
}

// The box's length limit only applies to typing, not to text from the address.
function cutToFit(text) {
  return text.slice(0, input.maxLength);
}

function jumpTo(rowIndex) {
  const row = table.tBodies[0].rows[rowIndex];
  row.focus({ preventScroll: true });
  row.scrollIntoView({ block: "center" });
}

function fillSelect(select, values) {
  for (const value of [...new Set(values)].sort()) select.add(new Option(value, value));
}

function setSelect(select, value) {
  select.value = value;
  if (select.selectedIndex === -1) select.value = ""; // an unknown value in the address
}
