import { expect, test } from "bun:test"
import { runTool } from "../src/core"
test("generates retail check digits and rejects an incorrect digit", async () => {
  for (const [id, input, expected] of [
    ["ean-barcode", "400638133393", "4006381333931"],
    ["upc-barcode", "03600029145", "036000291452"],
  ])
    expect((await runTool(id, input)).metrics?.value).toBe(expected)
  await expect(runTool("ean-barcode", "4006381333939")).rejects.toThrow(
    "Invalid value",
  )
  expect(
    (await runTool("barcode-generator", "ABC-1234", { symbology: "Code 39" }))
      .value,
  ).toContain("<svg")
})
