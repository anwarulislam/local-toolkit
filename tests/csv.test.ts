import { test, expect } from "bun:test"
import { runTool } from "../src/core"
const sample =
  'name,city\n"Ada, A.","New\nYork"\nAda Lovelace,001\nAda Lovelace,001'
test("preserves multiline and quoted cells and leading zeroes", async () => {
  const a = JSON.parse(String((await runTool("csv-to-json", sample)).value))
  expect(a[0]).toEqual({ name: "Ada, A.", city: "New\nYork" })
  expect(a[1].city).toBe("001")
  expect((await runTool("json-to-csv", JSON.stringify(a))).value).toBe(sample)
})
test("validates row widths, duplicate headers for JSON and incomplete quotes", async () => {
  for (const s of ["a,b\n1", 'a,b\n"x,y'])
    await expect(runTool("csv-validator", s)).rejects.toThrow("Record")
  await expect(runTool("csv-to-json", "a,a\n1,2")).rejects.toThrow("unique")
})
test("presets perform their specific transformations", async () => {
  const result = async (id: string, src: string, opts = {}) =>
    (await runTool(id, src, opts)).value
  expect(await result("csv-duplicates", "a\n1\n1\n2")).toBe("a\n1\n2")
  expect(await result("csv-cleaner", "a\n 2 \n\n1")).toBe("a\n2\n1")
  expect(await result("csv-split-column", "name\nAda Lovelace")).toBe(
    "name_1,name_2\nAda,Lovelace",
  )
  expect(await result("csv-merge-columns", "name,city\nA,B")).toBe(
    "name_city\nA B",
  )
  expect(
    await result("csv-sort-filter", "name\nitem10\nitem2", {
      sort: "Ascending",
    }),
  ).toBe("name\nitem2\nitem10")
  expect(await result("csv-to-tsv", "a,b\n1,2")).toBe("a\tb\n1\t2")
  expect(await result("tsv-to-csv", "a\tb\n1\t2")).toBe("a,b\n1,2")
  expect(await result("csv-formatter", "a\n=2", { safe: true })).toContain(
    "'=2",
  )
  expect(
    JSON.parse(String(await result("csv-missing", "a,b\n1,")))[1].missing,
  ).toBe(1)
  expect(
    await result("csv-delimiter-converter", "a,b\n1,2", { output: "Pipe" }),
  ).toBe("a|b\n1|2")
})
