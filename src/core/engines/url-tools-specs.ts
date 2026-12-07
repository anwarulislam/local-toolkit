import { toggle, type Field, type Spec } from "../types"
export const urlReaders = [
  "url-parser",
  "url-cleaner",
  "utm-cleaner",
  "query-string-parser",
]
export const linkExample =
  "https://shop.example.com:8443/products/summer%20hat?id=72&color=red&utm_source=newsletter&utm_campaign=spring&fbclid=IwAR0x#reviews"
export const utmFields = [
  [
    "source",
    "Source *",
    "Where traffic comes from, such as google or newsletter",
    "newsletter",
  ],
  ["medium", "Medium *", "Marketing medium, such as email or cpc", "email"],
  ["campaign", "Campaign *", "Campaign name", "spring-launch"],
  ["id", "Campaign ID", "", ""],
  ["term", "Term", "Paid search keywords", ""],
  ["content", "Content", "Distinguishes ads or links in a campaign", ""],
]
export const urlToolsSpecs: Spec[] = [
  ...urlReaders,
  "query-string-builder",
  "utm-builder",
  "github-url-parser",
].map((id) => ({
  id,
  input: "text",
  accept: "text/*,.txt",
  example:
    id === "utm-builder"
      ? "https://example.com/pricing"
      : id === "query-string-builder"
        ? "https://example.com/search"
        : id === "github-url-parser"
          ? "https://github.com/vercel/next.js/blob/canary/packages/next/package.json"
          : linkExample,
  fields: urlReaders.includes(id)
    ? [
        toggle("all", "Remove all parameters"),
        toggle("fragment", "Remove #fragment"),
      ]
    : id === "utm-builder"
      ? utmFields.map(([key, label, , initial]): Field => ({
          key,
          label,
          type: "text",
          initial,
        }))
      : id === "query-string-builder"
        ? [
            {
              key: "pairs",
              label: "Parameters (JSON pairs)",
              type: "text",
              initial: '[["q","local first tools"],["page","2"]]',
            },
            toggle("plus", "Encode spaces as +"),
          ]
        : [],
}))
