// filter.js: narrows results by State and Status.
// A filter set to "" is off. Search always runs first, on all companies, so we can
// tell someone how many results they would get by removing a filter.

export function applyFilters(results, { state, status }) {
  return results.filter(({ company }) =>
    (state === "" || company.state === state) &&
    (status === "" || company.status === status)
  );
}

// With only a filter chosen and nothing typed: every company, in alphabetical order.
export function listAll(companies) {
  return companies
    .map((company) => ({ company, tier: null, matchedOldName: false }))
    .sort((a, b) =>
      a.company.name.localeCompare(b.company.name) ||
      a.company.incorporated.localeCompare(b.company.incorporated)
    );
}

// For the "no results" message. Tries removing one filter, then the other. Offers
// removing both only if neither helps alone.
// Returns a list of { label, count, filters }, where filters is what to switch to.
export function waysToGetResults(results, { state, status }) {
  const tryFilters = (label, filters) => ({ label, filters, count: applyFilters(results, filters).length });
  const useful = ({ count }) => count > 0;

  const removeOne = [];
  if (state) removeOne.push(tryFilters(`Remove State: ${state}`, { state: "", status }));
  if (status) removeOne.push(tryFilters(`Remove Status: ${status}`, { state, status: "" }));

  const helpful = removeOne.filter(useful);
  if (helpful.length > 0) return helpful;
  return [tryFilters("Remove both filters", { state: "", status: "" })].filter(useful);
}
