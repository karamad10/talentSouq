// Copied from the app (karehan/packages/shared/src/text-format.ts) so titles and
// places read the same on the website as in the app. Keep the two in step.
// Display formatting for text people type: job titles and places.
//
// Titles reach the app typed every possible way: "chro", "Chro ", "senior
// manager accountant". Shown as typed they look careless next to listings
// written properly, and a title-caser that does not know acronyms turns "CHRO"
// into "Chro", which is exactly the complaint that started this file.

/**
 * Acronyms that must stay in capitals inside a job title. The list is
 * deliberately conservative: a real word here would be shouted wherever it
 * appears.
 */
const TITLE_ACRONYMS = new Set([
  // C-suite and executive titles
  "ceo", "cfo", "coo", "cto", "cio", "cmo", "chro", "cpo", "cro", "cso", "cdo", "cco", "cxo", "cao", "cbo",
  "vp", "svp", "evp", "avp", "gm", "md",
  // Functions and fields
  "hr", "hrbp", "it", "ux", "ui", "qa", "qc", "pr", "pmo", "bi", "ai", "ml", "seo", "sem", "crm", "erp", "sap",
  "kpi", "mep", "hse", "hsse", "qhse", "ehs", "fp&a", "r&d", "l&d", "f&b", "b2b", "b2c", "api", "aws", "sql",
  "php", "ios", "ehr", "icu", "er", "rn", "gp", "ent", "ob", "gyn",
  // Regions
  "gcc", "uae", "ksa", "usa", "uk", "eu", "mena", "emea", "apac",
  // Qualifications that turn up in titles
  "acca", "cpa", "cfa", "pmp", "cipd", "mba",
  // Roman numerals for grades
  "ii", "iii", "iv",
]);

/** Spelled with a lower-case letter on purpose. */
const TITLE_SPECIAL: Record<string, string> = { ios: "iOS" };

/** Joining words that stay lower case unless they open the title. */
const SMALL_WORDS = new Set(["of", "and", "for", "the", "in", "at", "to", "on", "with", "a", "an", "or"]);

function hasLatinLetters(s: string): boolean {
  return /[A-Za-z]/.test(s);
}

function capitalise(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * "chro" → "CHRO", "senior manager accountant" → "Senior Manager Accountant",
 * "head of hr" → "Head of HR". A word typed in deliberate mixed case
 * ("McKinsey", "eCommerce") is left alone, and so is Arabic, which has no case.
 */
export function formatJobTitle(raw: string | null | undefined): string {
  const text = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!text || !hasLatinLetters(text)) return text;

  // Keep the separators so "Finance/Accounts" and "Head - HR" survive as typed.
  const parts = text.split(/(\s+|\/|–|—|-|,|\(|\))/);
  let wordIndex = 0;
  return parts
    .map((part) => {
      if (!part || !hasLatinLetters(part)) return part;
      const lower = part.toLowerCase();
      const first = wordIndex === 0;
      wordIndex++;
      if (TITLE_SPECIAL[lower]) return TITLE_SPECIAL[lower];
      if (TITLE_ACRONYMS.has(lower)) return part.toUpperCase();
      if (!first && SMALL_WORDS.has(lower)) return lower;
      const allLower = part === lower;
      const allUpper = part === part.toUpperCase();
      // Mixed case is a choice the person made ("McKinsey"): keep it.
      if (!allLower && !allUpper) return part;
      // A short all-caps word is most likely an acronym we do not list ("SAP", "MEP").
      if (allUpper && part.length <= 4) return part;
      return capitalise(part);
    })
    .join("");
}

/**
 * One spelling per place, so "Dubai, UAE" and "Dubai, United Arab Emirates" do
 * not sit next to each other in the same list. The short form wins: it is how
 * the region writes it and it leaves room on a card.
 */
const PLACE_SPELLINGS: [RegExp, string][] = [
  [/\bUnited Arab Emirates\b/gi, "UAE"],
  [/\bU\.A\.E\.?(?=\s|,|$)/gi, "UAE"],
  [/\bKingdom of Saudi Arabia\b/gi, "Saudi Arabia"],
  [/\bK\.S\.A\.?(?=\s|,|$)/gi, "Saudi Arabia"],
  [/\bKSA\b/g, "Saudi Arabia"],
  [/\bSyrian Arab Republic\b/gi, "Syria"],
];

export function formatLocation(raw: string | null | undefined): string {
  let text = (raw ?? "").replace(/\s+/g, " ").trim();
  for (const [pattern, replacement] of PLACE_SPELLINGS) text = text.replace(pattern, replacement);
  // "Dubai , UAE" and a trailing comma left by an empty city.
  return text.replace(/\s+,/g, ",").replace(/^,\s*|,\s*$/g, "").trim();
}

/**
 * For free text that is not just a title, like a profile headline ("chro
 * looking for a board role"): fix the acronyms and the first letter, and leave
 * every other word as the person wrote it.
 */
/** Acronyms that are also ordinary words or names in a sentence ("it", "Ent"). */
const AMBIGUOUS_IN_PROSE = new Set(["it", "er", "ob", "ent", "gp", "md", "rn", "ii", "iv", "eu", "ai", "pr", "gyn"]);

export function formatHeadline(raw: string | null | undefined): string {
  const text = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!text || !hasLatinLetters(text)) return text;
  const fixed = text.replace(/[A-Za-z][A-Za-z&]*/g, (word) => {
    const lower = word.toLowerCase();
    if (TITLE_SPECIAL[lower]) return TITLE_SPECIAL[lower];
    return TITLE_ACRONYMS.has(lower) && !AMBIGUOUS_IN_PROSE.has(lower) ? word.toUpperCase() : word;
  });
  return fixed.charAt(0).toUpperCase() + fixed.slice(1);
}

/**
 * "Dubai" + "United Arab Emirates" → "Dubai, UAE", without saying the country
 * twice when the city field already names it ("Dubai, UAE" + UAE was shown as
 * "Dubai, UAE, UAE").
 */
export function formatCityCountry(city: string | null | undefined, country: string | null | undefined): string {
  const c = formatLocation(city);
  const k = formatLocation(country);
  if (!k) return c;
  if (!c) return k;
  const parts = c.split(",").map((p) => p.trim().toLowerCase());
  return parts.includes(k.toLowerCase()) ? c : `${c}, ${k}`;
}
