import { select, numeric, toggle, type Field, type Spec } from "../types"
const count = numeric("count", "How many", 1, 50, 1, 1),
  batch = numeric("count", "How many", 1, 10000, 1, 1)
const alpha: Field = {
  key: "alphabet",
  label: "Custom alphabet (distinct printable ASCII)",
  type: "text",
  initial: "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
}
const length = (initial: number) =>
  numeric("length", "Length", 1, 256, 1, initial)
const key = (initial: string) => [
  select("bits", "Key size (bits)", ["128", "192", "256", "384", "512"], "256"),
  select("encoding", "Encoding", ["Hex", "Base64", "Base64URL"], initial),
  count,
]
const fields: Record<string, Field[]> = {
  "password-generator": [
    numeric("length", "Length", 6, 128, 1, 20),
    toggle("lower", "Lowercase", true),
    toggle("upper", "Uppercase", true),
    toggle("digits", "Digits", true),
    toggle("symbols", "Symbols", true),
    toggle("avoid", "Avoid look-alikes", true),
    count,
  ],
  "random-string": [length(32), alpha, count],
  "random-hex": [length(32), count],
  "pin-generator": [length(6), count],
  "secret-generator": key("Hex"),
  "random-base64": key("Base64"),
  "nanoid-generator": [
    numeric("length", "Length", 4, 64, 1, 21),
    {
      ...alpha,
      initial:
        "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-",
    },
    batch,
  ],
  "uuid-generator": [
    select("version", "Version", ["v4", "v7"]),
    toggle("upper", "Uppercase"),
    toggle("hyphens", "Hyphens", true),
    toggle("braces", "Braces"),
    batch,
  ],
}
export const randomSpecs: Spec[] = Object.entries(fields).map(
  ([id, fields]) => ({
    id,
    input: "none",
    accept: "",
    fields,
    note: "Generated values stay in this workspace unless you copy or download them.",
  }),
)
