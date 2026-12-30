// tests.js: runs each check and shows what was expected and what happened.

import { loadCompanies, parseCsv, rowsToCompanies } from "../js/load.js";
import { normaliseName, splitName, normaliseCin } from "../js/normalise.js";
import { searchCompanies } from "../js/search.js";
import { formatDate, formatRupees } from "../js/render.js";

const results = document.querySelector("#results");
const summary = document.querySelector("#summary");
let passed = 0;
let total = 0;
let list;

function section(title) {
  const heading = document.createElement("h2");
  heading.textContent = title;
  list = document.createElement("ul");
  results.append(heading, list);
}

function check(label, actual, expected) {
  const got = JSON.stringify(actual);
  const want = JSON.stringify(expected);
  const ok = got === want;
  total++;
  if (ok) passed++;

  const item = document.createElement("li");
  item.className = ok ? "pass" : "fail";
  const mark = document.createElement("b");
  mark.textContent = ok ? "Pass " : "FAIL ";
  const detail = document.createElement("small");
  detail.textContent = ok ? `Got ${got}` : `Expected ${want}, got ${got}`;
  item.append(mark, label, detail);
  list.append(item);
}

function errorFrom(action) {
  try { action(); return "no error"; } catch (error) { return error.message; }
}

async function run() {
  const companies = await loadCompanies("../data/companies.csv");
  const count = (test) => companies.filter(test).length;

  section("Loading");
  check("All companies load", companies.length, 600);
  check("Every CIN is different", new Set(companies.map((c) => c.cin)).size, 600);
  check("Every CIN has 21 characters", count((c) => c.cin.length === 21), 600);
  check("Companies with a former name", count((c) => c.oldName !== ""), 90);
  check("Number of states", new Set(companies.map((c) => c.state)).size, 10);
  check("The four statuses", [...new Set(companies.map((c) => c.status))].sort(),
    ["Active", "Amalgamated", "Strike Off", "Under Liquidation"]);
  check("Paid-up capital is always a number above 0", count((c) => c.paidUp > 0), 600);
  const { match, ...quillon } = companies.find((c) => c.cin === "U91543WB1991PTC100411");
  check("One full row reads correctly", quillon, {
    cin: "U91543WB1991PTC100411", name: "Quillon Agro India Private Limited",
    oldName: "Everline Foods Pvt Ltd", state: "West Bengal",
    incorporated: "1991-10-04", status: "Active", paidUp: 47400000,
  });
  check("Commas and quotes inside a cell", parseCsv('a,"b, ""c"""\r\n1,2\r\n'), [["a", 'b, "c"'], ["1", "2"]]);
  check("A wrong file gives a clear error", errorFrom(() => rowsToCompanies([["name"]])),
    "The company list is missing: company_number, old_name, state, incorporated, status, paid_up_capital_inr.");

  section("Cleaning up names");
  check("Pvt Ltd", normaliseName("Harbourly Electricals Pvt Ltd"), "harbourly electricals private limited");
  check("Pvt. Ltd. with dots", normaliseName("Harbourly Electricals Pvt.Ltd."), "harbourly electricals private limited");
  for (const ending of ["Pvt Ltd", "Pvt. Ltd.", "Pvt. Ltd", "Private Ltd"]) {
    check(`"${ending}" becomes "private limited"`, normaliseName(`Girnar Infra ${ending}`), "girnar infra private limited");
  }
  check("(P) Ltd", normaliseName("Harbourly Electricals (P) Ltd"), "harbourly electricals private limited");
  check("Capitals and extra spaces", normaliseName("  MANTHAN   Logistics "), "manthan logistics");
  check("(India) is kept apart from the main name", splitName("Girnar Infra (India) Limited"),
    { full: "girnar infra india limited", core: ["girnar", "infra"], legal: ["india", "limited"] });
  check("Only spaces", splitName("   "), { full: "", core: [], legal: [] });
  check("Only symbols", splitName("%%%###"), { full: "", core: [], legal: [] });

  section("Cleaning up CINs");
  check("Lowercase with a space", normaliseCin("u91543 wb1991"), "U91543WB1991");
  check("Last digits only", normaliseCin(" 100411 "), "100411");

  section("Old names, compared with current names");
  const original = new Set(companies.map((c) => c.name));
  const cleaned = new Set(companies.map((c) => c.match.name.full));
  check("Match before cleaning", count((c) => original.has(c.oldName)), 30);
  check("Match after cleaning", count((c) => c.match.oldName && cleaned.has(c.match.oldName.full)), 53);
  const harbourly = normaliseName("Harbourly Electricals Private Limited");
  check("Has the Harbourly name now", companies.filter((c) => c.match.name.full === harbourly).map((c) => c.cin),
    ["U78609RJ2019PTC145210"]);
  check("Used to have the Harbourly name", companies.filter((c) => c.match.oldName?.full === harbourly).map((c) => c.cin),
    ["U16488TG1997PTC100685", "U80635KL2019PTC169733"]);

  const search = (text) => searchCompanies(companies, text);
  const cins = (text) => search(text).results.map((r) => r.company.cin);
  const names = (text) => search(text).results.map((r) => r.company.name);
  const quillonCin = "U91543WB1991PTC100411";

  section("Search by CIN");
  for (const text of [quillonCin, "u91543 wb1991", "100411", "411"]) check(text, cins(text), [quillonCin]);
  check("2019 does not match years in the middle of a CIN", cins("2019"), []);
  check("Two digits asks for more", search("41").status, "too-short");

  section("Search by former name");
  check("Everline Foods", cins("Everline Foods"), [quillonCin]);
  check("Harbourly Electricals Private Limited: the 3 real matches first", cins("Harbourly Electricals Private Limited").slice(0, 3),
    ["U78609RJ2019PTC145210", "U16488TG1997PTC100685", "U80635KL2019PTC169733"]);
  check("Same search: similar names after them", names("Harbourly Electricals Private Limited").slice(3),
    ["Harbourly Electricals Limited", "Harbourly Electricals India Private Limited",
     "Harbourly Electricals India Limited", "Yashodeep Foods Limited"]);
  check("Vasundhra Healthcare Private Limited: the 3 real matches first", cins("Vasundhra Healthcare Private Limited").slice(0, 3),
    ["U69439KL2013PTC117536", "U80635KL2019PTC169733", "U42723KL2017PTC114385"]);

  section("Name variants and near-twins");
  check("girnar infra pvt ltd", names("girnar infra pvt ltd"),
    ["Girnar Infra Private Limited", "Girnar Infra Private Limited", "Girnar Infra (India) Limited"]);
  check("girnar infra india", names("girnar infra india"),
    ["Girnar Infra (India) Limited", "Girnar Infra Private Limited", "Girnar Infra Private Limited"]);
  check("bluepeak infra ltd", names("bluepeak infra ltd").sort(),
    ["Bluepeak Infra India Limited", "Bluepeak Infra India Private Limited", "Bluepeak Infra Private Limited"]);
  check("manthan logistics: same order as the design", cins("manthan logistics"),
    ["U41667KA1994PTC104110", "U16488TG1997PTC100685", "U98736TG2000PTC157129", "U10578RJ2006PTC147813",
     "U36240MH2012PTC125756", "U10105KL2018PLC137675", "U42931RJ2008PTC175761"]);
  check("Kaveriya Trading Private Limited: exact matches first", names("Kaveriya Trading Private Limited").slice(0, 5),
    Array(5).fill("Kaveriya Trading Private Limited"));
  check("logistics: found in the middle of a name", search("logistics").results.length >= 37, true);
  const full = "manthan logistics pvt ltd";
  const stages = [];
  for (let i = "manthan logistics".length; i <= full.length; i++) stages.push(cins(full.slice(0, i)).length);
  check("All 7 stay visible while typing pvt ltd", stages, Array(stages.length).fill(7));

  section("Odd input");
  check("Empty", search("").status, "empty");
  check("Only spaces", search("    ").status, "empty");
  check("Only symbols", search("%%%###"), { status: "done", results: [] });
  check("Nonsense", cins("qwertyuiop"), []);
  check("300 characters", cins("a".repeat(300)), []);
  check("Only private limited", search("private limited").status, "too-general");

  section("Dates and capital");
  check("Date", formatDate("1994-04-25"), "25 Apr 1994");
  check("Lakh", formatRupees(600000), "₹6 L");
  check("Crore", formatRupees(42900000), "₹4.29 Cr");
}

run()
  .then(() => { summary.textContent = `${passed} of ${total} passed`; })
  .catch((error) => { summary.textContent = `The tests stopped: ${error.message}`; });
