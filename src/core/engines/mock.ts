import { Faker, en } from "@faker-js/faker"
import Papa from "papaparse"
import { fakeKinds, type MockField } from "./mock-specs"
import { runSqlBuild } from "./sql-build"
import type { Engine } from "../types"
export const runMock: Engine = async (_, o, id) => {
  const fields: MockField[] = JSON.parse(String(o.schema)),
    count = Number(o.count)
  if (
    !Array.isArray(fields) ||
    !fields.length ||
    fields.length > 64 ||
    count * fields.length > 1000000
  )
    throw new Error("Provide 1–64 fields and up to one million cells.")
  if (
    fields.some(
      (v) =>
        !v ||
        typeof v.name !== "string" ||
        !v.name.trim() ||
        !fakeKinds.includes(v.kind) ||
        ![0, 10, 30].includes(v.nulls),
    )
  )
    throw new Error("Give each field a name, type and null frequency.")
  if (new Set(fields.map((v) => v.name)).size !== fields.length)
    throw new Error("Field names must be unique.")
  const f = new Faker({ locale: [en] })
  f.seed(Number(o.seed))
  const at = () =>
      f.date.between({
        from: "2020-01-01T00:00:00Z",
        to: "2025-12-31T23:59:59Z",
      }),
    n = (a = 0, b = 100) => f.number.int({ min: a, max: b }),
    data = Array.from({ length: count }, (_, i) => {
      const first = f.person.firstName(),
        last = f.person.lastName(),
        name = first + " " + last,
        local = (first + "." + last)
          .normalize("NFKD")
          .replace(/[^a-zA-Z.]/g, "")
          .toLowerCase(),
        entry = (v: MockField) => {
          if (v.nulls && n(1, 100) <= v.nulls) return null
          const k = fakeKinds.indexOf(v.kind),
            min = v.min ?? 0,
            max = v.max ?? 100
          if (
            (k === 16 || k === 17) &&
            (!Number.isFinite(min) || !Number.isFinite(max) || min > max)
          )
            throw new Error("Minimum must be less than or equal to maximum.")
          switch (k) {
            case 0:
              return i + 1
            case 1:
              return f.string.uuid()
            case 2:
              return first
            case 3:
              return last
            case 4:
              return name
            case 5:
              return local + n(1, 99) + "@example.com"
            case 6:
              return local.replace(".", "_") + n(1, 99)
            case 7:
              return "+1 (202) 555-01" + String(n(0, 99)).padStart(2, "0")
            case 8:
              return f.company.name()
            case 9:
              return f.person.jobTitle()
            case 10:
              return f.location.streetAddress()
            case 11:
              return f.location.city()
            case 12:
              return f.location.country()
            case 13:
              return f.location.zipCode()
            case 14:
              return f.location.latitude()
            case 15:
              return f.location.longitude()
            case 16:
              return n(Math.ceil(min), Math.floor(max))
            case 17:
              return f.number.float({ min, max, fractionDigits: 2 })
            case 18:
              return Number(f.commerce.price())
            case 19:
              return f.datatype.boolean()
            case 20:
              return at().toISOString().slice(0, 10)
            case 21:
              return at().toISOString()
            case 22:
              return Math.floor(+at() / 1000)
            case 23:
              return f.lorem.word()
            case 24:
              return f.lorem.sentence()
            case 25:
              return f.lorem.paragraph()
            case 26:
              return f.color.rgb()
            case 27:
              return "https://example.com/" + f.lorem.slug()
            case 28:
              return "192.0.2." + n(1, 254)
            case 29:
              return f.helpers.arrayElement(["active", "pending", "inactive"])
            case 30: {
              const choices = String(v.value || "")
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean)
              if (!choices.length)
                throw new Error("Provide at least one choice.")
              return f.helpers.arrayElement(choices)
            }
            default:
              return v.value || ""
          }
        }
      return Object.fromEntries(fields.map((v) => [v.name, entry(v)]))
    }),
    format = String(o.format)
  let value = JSON.stringify(data, null, 2),
    mime = "application/json"
  if (format === "SQL") {
    value = String(
      (
        await runSqlBuild(
          value,
          {
            mode: "JSON",
            table: "users",
            ddl: true,
            empty: true,
            batch: 100,
            dialect: "PostgreSQL",
          },
          "json-to-sql",
        )
      ).value,
    )
    mime = "text/plain"
  } else if (format === "CSV") {
    value = Papa.unparse(data, { newline: "\n", escapeFormulae: true })
    mime = "text/csv"
  } else if (format === "TS") {
    const numeric = [0, 14, 15, 16, 17, 18, 22]
    value =
      "export interface Row {\n" +
      fields
        .map(
          (v) =>
            "  " +
            (/^[a-zA-Z_$][\w$]*$/.test(v.name)
              ? v.name
              : JSON.stringify(v.name)) +
            ": " +
            (numeric.includes(fakeKinds.indexOf(v.kind))
              ? "number"
              : v.kind === "Boolean"
                ? "boolean"
                : "string") +
            (v.nulls ? " | null" : "") +
            ";",
        )
        .join("\n") +
      "\n}\n\nexport const data: Row[] = " +
      value +
      ";\n"
    mime = "text/plain"
  }
  return {
    value,
    mime,
    filename: "mock-data." + format.toLowerCase(),
    metrics: {
      preview: JSON.stringify(data.slice(0, 8)),
      status:
        count.toLocaleString("en-US") +
        " synthetic rows · " +
        Math.ceil(new Blob([value]).size / 1024) +
        " KB · synthetic contact details",
      id,
    },
  }
}
