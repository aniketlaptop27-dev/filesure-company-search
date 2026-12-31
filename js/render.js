// render.js: draws the results table.
// Always uses textContent, never innerHTML, so nothing typed in the box can run as code.

import { normaliseName } from "./normalise.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function renderTable(table, results, words) {
  table.hidden = results.length === 0;
  table.tBodies[0].replaceChildren(...results.map((result) => makeRow(result, words)));
}

function makeRow({ company, matchedOldName }, words) {
  const row = document.createElement("tr");
  row.setAttribute("role", "row"); // the phone layout would otherwise hide the table from screen readers
  row.tabIndex = -1; // lets the results count jump to a row

  // Highlight the name that matched: the current one or the former one, not both.
  const name = document.createElement("span");
  name.append(highlight(company.name, matchedOldName ? [] : words));
  const nameParts = [name];
  if (company.oldName) {
    const former = document.createElement("i");
    former.append("formerly ", highlight(company.oldName, matchedOldName ? words : []));
    if (matchedOldName) former.append(" · found by this old name");
    nameParts.push(former);
  }

  const badge = document.createElement("span");
  badge.className = `badge ${company.status.toLowerCase().replaceAll(" ", "-")}`;
  badge.textContent = company.status;

  row.append(
    makeCell("name", ...nameParts),
    makeCell("cin", company.cin),
    makeCell("state", company.state),
    makeCell("date", formatDate(company.incorporated)),
    makeCell("money", formatRupees(company.paidUp)),
    makeCell("status", badge),
  );
  return row;
}

function makeCell(className, ...content) {
  const cell = document.createElement("td");
  cell.setAttribute("role", "cell");
  cell.className = className;
  cell.append(...content);
  return cell;
}

// Wraps the matched part of a name in <mark>. Neighbouring matched words share one mark.
export function highlight(name, words) {
  const ranges = [];
  for (const { 0: shown, index } of name.matchAll(/[a-z0-9]+/gi)) {
    const clean = normaliseName(shown); // "Pvt" -> "private"
    const lengths = words.filter((word) => clean.startsWith(word)).map((word) => word.length);
    if (lengths.length === 0) continue;

    const longest = Math.max(...lengths);
    const end = index + (longest === clean.length ? shown.length : Math.min(longest, shown.length));
    const previous = ranges.at(-1);
    const isNextWord = previous && !/[a-z0-9]/i.test(name.slice(previous.end, index));
    if (isNextWord) previous.end = end;
    else ranges.push({ start: index, end });
  }

  const fragment = document.createDocumentFragment();
  let position = 0;
  for (const { start, end } of ranges) {
    const mark = document.createElement("mark");
    mark.textContent = name.slice(start, end);
    fragment.append(name.slice(position, start), mark);
    position = end;
  }
  fragment.append(name.slice(position));
  return fragment;
}

// "1994-04-25" -> "25 Apr 1994"
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

// 600000 -> "₹6 L", 42900000 -> "₹4.29 Cr"
export function formatRupees(amount) {
  const [size, unit] = amount >= 10000000 ? [10000000, "Cr"] : [100000, "L"];
  return `₹${Number((amount / size).toFixed(2))} ${unit}`;
}
