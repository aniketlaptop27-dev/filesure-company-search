// render.js: draws the message line and the results table.
// Always uses textContent, so nothing typed in the box can run as code.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function renderResults({ status, results }, text, { message, table, body }) {
  message.textContent = messageFor(status, results.length, text);
  table.hidden = results.length === 0;
  body.replaceChildren(...results.map(({ company }) => makeRow(company)));
}

function messageFor(status, count, text) {
  if (status === "empty") {
    return "Try a name (Manthan Logistics), a former name (Everline Foods) or the end of a CIN (100411).";
  }
  if (status === "too-short") return "Type at least 3 characters of the CIN.";
  if (status === "too-general") return "Almost every company has those words. Add a more distinctive part of the name.";
  if (count === 0) return `No company matches “${text.trim()}”. Check the spelling, or search by CIN.`;
  return count === 1 ? "1 company found" : `${count} companies found`;
}

function makeRow(company) {
  const row = document.createElement("tr");
  const nameCell = makeCell(company.name);
  if (company.oldName) {
    const former = document.createElement("small");
    former.textContent = `formerly ${company.oldName}`;
    nameCell.append(former);
  }
  row.append(
    nameCell,
    makeCell(company.cin),
    makeCell(company.state),
    makeCell(formatDate(company.incorporated)),
    makeCell(formatRupees(company.paidUp)),
    makeCell(company.status),
  );
  return row;
}

function makeCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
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
