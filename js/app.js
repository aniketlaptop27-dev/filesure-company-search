// app.js: connects the page to the other parts.
// Every change follows the same path: read the form -> search -> filter -> draw.

import { loadCompanies } from "./load.js";
import { createSearch } from "./search.js";
import { applyFilters, listAll, waysToGetResults } from "./filter.js";
import { suggestNames } from "./spelling.js";
import { renderTable } from "./render.js";
import { readAddress, makeAddress } from "./address.js";
import {
  countText, summaryMessage, emptyMessage, tooShortMessage, tooGeneralMessage, noResultsMessage,
} from "./messages.js";

const find = (selector) => document.querySelector(selector);
const form = find("#search-form");
const input = find("#search-input");
const stateSelect = find("#state-filter");
const statusSelect = find("#status-filter");
const message = find("#message");
const announcement = find("#announcement");
const table = find("#results");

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
    if (results.length > 0) {
      content = summaryMessage({ results, didYouMean: found.didYouMean }, filters, jumpTo);
    } else if (found.status === "empty" && !browsing) content = emptyMessage(filters);
    else if (found.status === "too-short") content = tooShortMessage();
    else if (found.status === "too-general") content = tooGeneralMessage();
    else {
      content = noResultsMessage({
        text,
        status: found.status,
        filters,
        waysOut: waysToGetResults(beforeFilters, filters),
        suggestions: suggestionsFor(found, text),
      });
    }

    message.replaceChildren(...content);
    renderTable(table, results, found.words);
    announcement.textContent = results.length > 0 ? countText(results.length) : message.textContent;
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
    input.value = text.slice(0, input.maxLength); // the box only limits typing, not the address
    setSelect(stateSelect, state);
    setSelect(statusSelect, status);
    update();
  }

  input.addEventListener("input", update);
  stateSelect.addEventListener("change", update);
  statusSelect.addEventListener("change", update);
  form.addEventListener("submit", () => {
    update();
    input.blur(); // closes the keyboard on phones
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

  showAddress();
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

async function start() {
  // Attached before loading, so pressing Search early doesn't reload the page.
  form.addEventListener("submit", (event) => event.preventDefault());

  try {
    const companies = await loadCompanies("data/companies.csv");
    find("#company-count").textContent = companies.length;
    fillSelect(stateSelect, companies.map((company) => company.state));
    fillSelect(statusSelect, companies.map((company) => company.status));
    // Keep anything typed while the list was still loading.
    if (input.value) {
      history.replaceState(null, "", makeAddress({ ...readAddress(location.search), text: input.value }));
    }
    startSearching(companies);
  } catch (error) {
    console.error(error);
    message.textContent = "The company list could not be loaded. Please refresh the page.";
  }
}

start();
