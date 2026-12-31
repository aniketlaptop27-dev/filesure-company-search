// normalise.js: cleans up text so that different ways of typing the same thing match.
// The cleaned text is only used for matching. The page always shows the original.

// Words that describe the kind of company, not which company it is.
// They can affect the order of results, but never rule a company out.
const LEGAL_WORDS = new Set(["private", "limited", "india"]);

// "Girnar Infra (India) Pvt. Ltd." -> "girnar infra india private limited"
export function normaliseName(text) {
  return text
    .toLowerCase()
    .replace(/^\s*(m\/s\b|messrs\b)/, " ") // "M/s Manthan Logistics", common on Indian invoices
    .replace(/[^a-z0-9]+/g, " ") // punctuation and extra spaces become one space
    .replace(/\bltd\b/g, "limited")
    .replace(/\bpvt\b/g, "private")
    .replace(/\bp limited\b/g, "private limited") // "(P) Ltd" is common in India
    .trim();
}

// Splits a name into the parts that search needs.
// "Girnar Infra (India) Limited" ->
//   { full: "girnar infra india limited", core: ["girnar", "infra"], legal: ["india", "limited"] }
export function splitName(text) {
  const full = normaliseName(text);
  const words = full === "" ? [] : full.split(" ");
  return {
    full,
    core: words.filter((word) => !LEGAL_WORDS.has(word)),
    legal: words.filter((word) => LEGAL_WORDS.has(word)),
  };
}

// "u91543 wb1991" -> "U91543WB1991", and "CIN: U91543..." -> "U91543..."
export function normaliseCin(text) {
  return withoutCinLabel(text).toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function withoutCinLabel(text) {
  return text.replace(/^\s*CIN\b(\s*(no|number)\b)?/i, "");
}
