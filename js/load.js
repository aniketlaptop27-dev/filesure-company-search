// load.js: fetches companies.csv and turns each row into a company object.

import { splitName, normaliseCin } from "./normalise.js";

const COLUMNS = [
  "company_number",
  "name",
  "old_name",
  "state",
  "incorporated",
  "status",
  "paid_up_capital_inr",
];

const TIME_LIMIT = 20000; // milliseconds before giving up on a stuck download

export async function loadCompanies(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIME_LIMIT) });
  if (!response.ok) {
    throw new Error(`Could not load the company list (error ${response.status}).`);
  }
  return rowsToCompanies(parseCsv(await response.text()));
}

// Turns CSV text into a list of rows, each a list of cells.
// Reads one character at a time so that commas inside "quoted cells" are safe.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  const endCell = () => {
    row.push(cell.trim());
    cell = "";
  };
  const endRow = () => {
    endCell();
    if (row.some((value) => value !== "")) rows.push(row); // skip blank lines
    row = [];
  };

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') { cell += '"'; i++; } // "" means one real quote
      else inQuotes = false;
    } else if (char === '"') inQuotes = true;
    else if (char === ",") endCell();
    else if (char === "\n") endRow();
    else cell += char; // a Windows "\r" is removed by trim() in endCell
  }
  endRow(); // the last line may not end with a line break
  return rows;
}

export function rowsToCompanies([header = [], ...rows]) {
  const missing = COLUMNS.filter((column) => !header.includes(column));
  if (missing.length > 0) {
    throw new Error(`The company list is missing: ${missing.join(", ")}.`);
  }

  if (rows.length === 0) throw new Error("The company list is empty.");

  return rows.map((cells) => {
    const get = (column) => cells[header.indexOf(column)] ?? "";
    return {
      // Shown on the page, exactly as in the CSV
      cin: get("company_number"),
      name: get("name"),
      oldName: get("old_name"), // "" when there is no former name
      state: get("state"),
      incorporated: get("incorporated"), // YYYY-MM-DD, so it sorts correctly as text
      status: get("status"),
      paidUp: Number(get("paid_up_capital_inr")), // in rupees

      // Cleaned copies, used only for matching. Made once here, not on every keystroke.
      match: {
        cin: normaliseCin(get("company_number")),
        name: splitName(get("name")),
        oldName: get("old_name") ? splitName(get("old_name")) : null,
      },
    };
  });
}
