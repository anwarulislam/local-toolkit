import { select, numeric, toggle, type Spec, type Options } from "../types"
export const cleanGroups: Record<string, Record<string, string>> = {
  Whitespace: {
    trim: "Trim whitespace on each line",
    spaces: "Remove extra spaces",
  },
  Lines: {
    empty: "Remove empty lines",
    dedup: "Remove duplicate lines",
    fold: "Remove duplicates (ignore case)",
    numbers: "Remove leading line numbers",
  },
  Order: {
    asc: "Sort A → Z",
    desc: "Sort Z → A",
    natural: "Sort naturally (2 before 10)",
    length: "Sort by length",
    reverse: "Reverse line order",
    shuffle: "Shuffle lines",
  },
  Content: {
    urls: "Remove URLs",
    emails: "Remove email addresses",
    tags: "Strip HTML tags",
    quotes: "Smart quotes → straight quotes",
  },
}
export const extractNames = [
    "URLs",
    "Emails",
    "Hashtags",
    "Mentions",
    "Numbers",
    "Phone numbers",
  ],
  cleanRoutes: Record<string, string[]> = {
    "text-cleaner": ["trim", "empty", "dedup"],
    "strip-html-tags": ["tags"],
    "smart-quotes": ["quotes"],
    "shuffle-lines": ["shuffle"],
    "remove-duplicate-lines": ["dedup"],
    "remove-empty-lines": ["empty"],
    "sort-lines": ["natural"],
    "reverse-lines": ["reverse"],
    "trim-whitespace": ["trim"],
    "remove-extra-spaces": ["spaces"],
  }
export const extractRoutes = [
  "extract-urls",
  "extract-emails",
  "extract-hashtags",
  "extract-mentions",
  "extract-numbers",
  "extract-phone-numbers",
]
export function cleanerDefaults(id: string): Options {
  return Object.fromEntries(cleanFields(id).map((f) => [f.key, f.initial]))
}
function cleanFields(id: string) {
  const ix = extractRoutes.indexOf(id)
  return [
    select(
      "mode",
      "Operation",
      ["Clean", "Extract"],
      ix < 0 ? "Clean" : "Extract",
    ),
    ...Object.values(cleanGroups).flatMap((g) =>
      Object.entries(g).map(([k, label]) =>
        toggle(k, label, !!cleanRoutes[id]?.includes(k)),
      ),
    ),
    select("extract", "Extract", extractNames, extractNames[Math.max(0, ix)]),
    toggle("unique", "Unique only", true),
    numeric("seed", "Shuffle seed", 0, 2147483647, 1, 0),
  ]
}
export const repeatSample =
  "Our tools help people work faster. Our tools are simple to use, and our tools are private by design.\nPeople say this is fast. This is fast because everything runs locally. Everything runs locally on the the device."
export const cleanSpecs: Spec[] = [
  ...[
    "text-cleaner",
    "strip-html-tags",
    "smart-quotes",
    "shuffle-lines",
    "extract-phone-numbers",
  ].map((id): Spec => ({
    id,
    input: "text",
    accept: "text/plain,.txt,.md",
    fields: cleanFields(id),
  })),
  {
    id: "repeated-phrase-finder",
    input: "text",
    accept: "text/plain,.txt,.md",
    example: repeatSample,
    fields: [
      select("mode", "Mode", ["Words", "Phrases"], "Phrases"),
      numeric("words", "Min words", 2, 8, 1, 2),
      numeric("length", "Min length", 1, 20, 1, 3),
      toggle("common", "Ignore common words (the, and, of…)", true),
    ],
  },
  {
    id: "lorem-ipsum",
    input: "none",
    accept: "",
    fields: [
      select("mode", "Generate", ["Paragraphs", "Sentences", "Words"]),
      numeric("count", "How many", 1, 1000, 1, 3),
      toggle("start", "Start with “Lorem ipsum…”", true),
      toggle("html", "Wrap in <p> tags"),
      numeric("seed", "Shuffle seed", 0, 2147483647, 1, 0),
    ],
  },
]
