import { select, numeric, type Spec } from "../types"
export const fakeKinds = [
  "Sequential ID",
  "UUID",
  "First name",
  "Last name",
  "Full name",
  "Email (example.com)",
  "Username",
  "Phone (555)",
  "Company",
  "Job title",
  "Street address",
  "City",
  "Country",
  "Postal code",
  "Latitude",
  "Longitude",
  "Integer (range)",
  "Decimal (range)",
  "Price",
  "Boolean",
  "Date",
  "ISO date-time",
  "Unix timestamp",
  "Word",
  "Sentence",
  "Paragraph",
  "Hex color",
  "URL (example.com)",
  "IPv4 (documentation range)",
  "Status",
  "One of\u2026",
  "Constant",
]
export type MockField = {
  name: string
  kind: string
  nulls: number
  min?: number
  max?: number
  value?: string
}
export const defaultSchema: MockField[] = [
  { name: "id", kind: fakeKinds[0], nulls: 0 },
  { name: "name", kind: fakeKinds[4], nulls: 0 },
  { name: "email", kind: fakeKinds[5], nulls: 0 },
  { name: "age", kind: fakeKinds[16], min: 18, max: 75, nulls: 0 },
  { name: "plan", kind: fakeKinds[30], value: "free, pro, team", nulls: 0 },
  { name: "createdAt", kind: fakeKinds[21], nulls: 0 },
]
export const mockFormats = ["JSON", "CSV", "SQL", "TS"]
export const mockSpecs: Spec[] = [
  "mock-data-generator",
  "mock-json",
  "mock-csv",
].map((id) => ({
  id,
  input: "none",
  accept: "",
  fields: [
    {
      key: "schema",
      type: "text",
      label: "Schema",
      initial: JSON.stringify(defaultSchema),
    },
    numeric("count", "Custom count", 1, 50000, 1, 100),
    numeric("seed", "Seed", 0, 2147483647, 1, 42),
    select("format", "Export", mockFormats, id === "mock-csv" ? "CSV" : "JSON"),
  ],
}))
