import { test, expect } from "bun:test"
import { PDFDocument } from "pdf-lib"
import create from "@neslinesli93/qpdf-wasm"
import { protectionArgs } from "../src/core/engines/pdf-protection"
import { describeTool } from "../src/core"
test("encrypted PDF password and permissions survive a qpdf round trip", async () => {
  const doc = await PDFDocument.create()
  doc.addPage()
  const q = await create({
    locateFile: () =>
      Bun.fileURLToPath(
        new URL("qpdf.wasm", import.meta.resolve("@neslinesli93/qpdf-wasm")),
      ),
  })
  const o = Object.fromEntries(
    describeTool("pdf-restrict").fields.map((f) => [f.key, f.initial]),
  )
  const fs = q.FS as typeof q.FS & {
    writeFile(path: string, bytes: Uint8Array): void
    unlink(path: string): void
  }
  fs.writeFile("/input.pdf", await doc.save())
  expect(
    q.callMain(
      protectionArgs("pdf-restrict", {
        ...o,
        password: "reader",
        owner: "owner",
      }),
    ),
  ).toBe(0)
  const cipher = q.FS.readFile("/output.pdf")
  expect(
    (await PDFDocument.load(cipher, { ignoreEncryption: true })).isEncrypted,
  ).toBe(true)
  fs.unlink("/output.pdf")
  fs.writeFile("/input.pdf", cipher)
  expect(q.callMain(protectionArgs("pdf-unlock", { current: "reader" }))).toBe(
    0,
  )
  expect(
    (await PDFDocument.load(q.FS.readFile("/output.pdf"))).getPageCount(),
  ).toBe(1)
})
