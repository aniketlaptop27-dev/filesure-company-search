// app.js: connects the search box to loading, searching and rendering.

import { loadCompanies } from "./load.js";
import { searchCompanies } from "./search.js";
import { renderResults } from "./render.js";

const form = document.querySelector("#search-form");
const input = document.querySelector("#search-input");
const page = {
  message: document.querySelector("#message"),
  table: document.querySelector("#results"),
  body: document.querySelector("#results tbody"),
};

function update(companies) {
  const text = input.value;
  renderResults(searchCompanies(companies, text), text, page);

  // Keep the search in the page address so it can be shared or reloaded.
  const address = text.trim() ? `?q=${encodeURIComponent(text.trim())}` : location.pathname;
  history.replaceState(null, "", address);
}

async function start() {
  const shared = new URLSearchParams(location.search).get("q");
  if (shared) input.value = shared;

  // Attached before loading, so pressing Search early doesn't reload the page.
  form.addEventListener("submit", (event) => event.preventDefault());

  try {
    const companies = await loadCompanies("data/companies.csv");
    input.addEventListener("input", () => update(companies));
    form.addEventListener("submit", () => {
      update(companies);
      input.blur(); // closes the keyboard on phones
    });
    update(companies);
  } catch (error) {
    console.error(error);
    page.message.textContent = "The company list could not be loaded. Please refresh the page.";
  }
}

start();
