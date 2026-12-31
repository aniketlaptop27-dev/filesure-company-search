// tests.js: runs each check and shows what was expected and what happened.

import { loadCompanies, parseCsv, rowsToCompanies } from "../js/load.js";
import { normaliseName, splitName, normaliseCin } from "../js/normalise.js";
import { createSearch, isExact } from "../js/search.js";
import { correctWords, makeVocabulary, suggestNames } from "../js/spelling.js";
import { applyFilters, listAll, waysToGetResults } from "../js/filter.js";
import { formatDate, formatRupees, highlight } from "../js/render.js";
import { readAddress, makeAddress } from "../js/address.js";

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

  check("An empty file gives a clear error", errorFrom(() => rowsToCompanies(parseCsv("company_number,name,old_name,state,incorporated,status,paid_up_capital_inr"))),
    "The company list is empty.");
  check("A missing file gives a clear error", await loadCompanies("../data/missing.csv").catch((error) => error.message),
    "Could not load the company list (error 404).");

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

  const search = createSearch(companies);
  const cins = (text) => search(text).results.map((r) => r.company.cin);
  const names = (text) => search(text).results.map((r) => r.company.name);
  const quillonCin = "U91543WB1991PTC100411";

  section("Search by CIN");
  for (const text of [quillonCin, "u91543 wb1991", "100411", "411"]) check(text, cins(text), [quillonCin]);
  check("2019 does not match years in the middle of a CIN", cins("2019"), []);
  check("Two digits asks for more", search("41").status, "too-short");

  section("CINs with mistakes");
  for (const [what, text] of [
    ["One wrong digit", "U91543WB1991PTC100412"], ["Two swapped digits", "U91534WB1991PTC100411"],
    ["Letter O for zero", "U91543WB1991PTC1OO411"], ["Letter I for one", "U9I543WBI99IPTCI004II"],
    ["One digit missing", "U91543WB199PTC100411"], ["Mistake in the first half", "u91534 wb1991"]]) {
    check(`${what}: ${text}`, [cins(text), search(text).didYouMean], [[quillonCin], quillonCin]);
  }
  check("With a label: CIN: U91543WB1991PTC100411", cins("CIN: U91543WB1991PTC100411"), [quillonCin]);
  check("Without the first letter: 91543", cins("91543"), [quillonCin]);
  check("A CIN that is nothing like a real one", cins("U99999XX2000PTC999999"), []);
  check("A short wrong number is not guessed", cins("100412"), []);

  // Change each character of 100 CINs, one at a time, and see if the right company comes back.
  const notFound = [];
  for (const { cin } of companies.slice(0, 100)) {
    for (let i = 0; i < cin.length; i++) {
      const typo = cin.slice(0, i) + (/\d/.test(cin[i]) ? (Number(cin[i]) + 1) % 10 : "X") + cin.slice(i + 1);
      if (!cins(typo).includes(cin)) notFound.push(typo);
    }
  }
  check("Every one-character mistake in 100 CINs (2100 tried)", notFound, []);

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

  section("Spelling mistakes");
  const countOf = (text) => names(text).reduce((counts, name) => ({ ...counts, [name]: (counts[name] ?? 0) + 1 }), {});
  check("manthan logistcs", cins("manthan logistcs"), cins("manthan logistics"));
  check("kaveria trading", countOf("kaveria trading"),
    { "Kaveriya Trading Private Limited": 5, "Kaveriya Trading India Private Limited": 1 });
  check("bluepek software", countOf("bluepek software"),
    { "Bluepeak Software Private Limited": 2, "Bluepeak Software India Private Limited": 2 });
  check("Did you mean", search("manthan logistcs").didYouMean, "Manthan Logistics");
  check("No Did you mean when spelt correctly", search("manthan logistics").didYouMean, null);
  check("No Did you mean for an unfinished word", search("manthan logis").didYouMean, null);
  check("Swapped letters: manthan lgoistics", cins("manthan lgoistics").length, 7);
  check("Split word: blue peak software", cins("blue peak software").length, 4);
  check("Mistake in the ending: girnar infra privte limted", names("girnar infra privte limted")[0], "Girnar Infra Private Limited");
  check("Mistake in a former name: everlin foods", cins("everlin foods"), [quillonCin]);
  check("Current names come before former names: harbourly electrcals", search("harbourly electrcals").results.map((r) => r.matchedOldName),
    [false, false, false, false, true, true, true]);
  check("India and Infra are not mixed up", names("girnar infra").every((name) => name.startsWith("Girnar Infra")), true);

  // Make every possible one-letter mistake in every word, and see if it is put right.
  const vocabulary = makeVocabulary(companies);
  let tried = 0;
  const wrong = [];
  for (const word of vocabulary) {
    for (let i = 0; i < word.length; i++) {
      const typos = [word.slice(0, i) + word.slice(i + 1), word.slice(0, i) + "x" + word.slice(i + 1), word.slice(0, i) + "x" + word.slice(i)];
      if (i > 0) typos.push(word.slice(0, i - 1) + word[i] + word[i - 1] + word.slice(i + 1));
      for (const typo of typos.filter((t) => t.length >= 4)) {
        tried++;
        const [fixed] = correctWords([typo], vocabulary);
        if (!word.startsWith(fixed)) wrong.push(`${typo} became ${fixed}, not ${word}`);
      }
    }
  }
  check(`One-letter mistakes put right (${tried} tried)`, wrong, []);

  section("Extra words and bigger mistakes");
  const seven = cins("manthan logistics");
  for (const text of ["manthan logistics karnataka", "Manthan Logistics Private Limited, Karnataka", "manthan logistics west bengal",
    "M/s Manthan Logistics", "the manthan logistics", "manthan logistics 1994", "manthan logistcs telangana",
    "manthanlogistics", "manten logistic"]) {
    check(text, cins(text).sort(), [...seven].sort());
  }
  check("Says which words were left out", search("manthan logistics west bengal").leftOut, "west bengal");
  check("Nothing left out of a normal search", search("manthan logistics pvt ltd").leftOut, "");
  check("qullion agro", cins("qullion agro").sort(), cins("quillon agro").sort());
  check("blue peek software", cins("blue peek software").length, 4);
  check("Did you mean gives the whole word", search("harborly electrical").didYouMean, "Harbourly Electricals");
  // Real words in a combination no company has must not be "corrected" to another company.
  const words = [0, 1].map((i) => [...new Set(companies.map((c) => c.match.name.core[i]))]);
  const real = new Set(companies.flatMap((c) => [c.match.name.core.join(" "), c.match.oldName?.core.join(" ")]));
  const madeUp = words[0].flatMap((a) => words[1].map((b) => `${a} ${b}`)).filter((name) => !real.has(name));
  check(`Correctly spelt names that don't exist find nothing (${madeUp.length} tried)`, madeUp.filter((name) => cins(name).length > 0), []);

  section("Exact and similar");
  const exactCount = (text) => search(text).results.filter(isExact).length;
  check("Harbourly Electricals Private Limited: 3 exact of 7", [exactCount("Harbourly Electricals Private Limited"), cins("Harbourly Electricals Private Limited").length], [3, 7]);
  check("Manthan Logistics Private Limited: 5 exact of 7", [exactCount("Manthan Logistics Private Limited"), cins("Manthan Logistics Private Limited").length], [5, 7]);

  section("Filters");
  const manthan = search("manthan logistics").results;
  check("manthan logistics in Telangana", applyFilters(manthan, { state: "Telangana", status: "" }).length, 2);
  check("manthan logistics, Amalgamated", applyFilters(manthan, { state: "", status: "Amalgamated" }).length, 3);
  const delhi = { state: "Delhi", status: "" };
  check("manthan logistics in Delhi", applyFilters(manthan, delhi).length, 0);
  check("Hint to remove the filter", waysToGetResults(manthan, delhi),
    [{ label: "Remove State: Delhi", filters: { state: "", status: "" }, count: 7 }]);
  check("Nothing typed, Kerala, Strike Off", applyFilters(listAll(companies), { state: "Kerala", status: "Strike Off" }).length, 6);
  const shared = { text: "manthan & co", state: "West Bengal", status: "Strike Off" };
  check("The page address keeps the search", readAddress(makeAddress(shared)), shared);

  section("Highlight");
  const marked = (name, words) => [...highlight(name, words).querySelectorAll("mark")].map((mark) => mark.textContent);
  check("Neighbouring words share one highlight", marked("Manthan Logistics Private Limited", ["manthan", "logistics"]), ["Manthan Logistics"]);
  check("Unfinished word", marked("Manthan Logistics Limited", ["manthan", "logi"]), ["Manthan Logi"]);
  check("Pvt Ltd in a former name", marked("Everline Foods Pvt Ltd", ["foods", "private", "limited"]), ["Foods Pvt Ltd"]);

  section("Odd input");
  check("Empty", search("").status, "empty");
  check("Only spaces", search("    ").status, "empty");
  check("Only symbols", cins("%%%###"), []);
  check("Nonsense", cins("qwertyuiop"), []);
  check("Nonsense gets no name suggestions", suggestNames(companies, "qwertyuiop"), []);
  check("Extra word gets a suggestion", suggestNames(companies, "manthan logistics xyz")[0], "Manthan Logistics");
  check("300 characters", cins("a".repeat(300)), []);
  check("pri, on its way to private", search("pri").status, "too-general");
  check("p does not match Private", search("p").results.every((r) => [...r.company.match.name.core, ...(r.company.match.oldName?.core ?? [])].some((word) => word.startsWith("p"))), true);
  check("Only private limited", search("private limited").status, "too-general");

  section("Dates and capital");
  check("Date", formatDate("1994-04-25"), "25 Apr 1994");
  check("Lakh", formatRupees(600000), "₹6 L");
  check("Crore", formatRupees(42900000), "₹4.29 Cr");
}

run()
  .then(() => { summary.textContent = `${passed} of ${total} passed`; })
  .catch((error) => { summary.textContent = `The tests stopped: ${error.message}`; });
