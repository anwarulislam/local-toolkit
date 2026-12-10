// PDF.js loads its parser worker, fonts, CMaps and image decoders from the same origin.
import { cp, mkdir } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
const pkg = dirname(
    fileURLToPath(import.meta.resolve("pdfjs-dist/package.json")),
  ),
  out = "public/vendor/pdfjs"
await mkdir(out, { recursive: true })
for (const file of ["pdf.min.mjs", "pdf.worker.min.mjs"])
  await cp(join(pkg, "build", file), join(out, file))
for (const item of ["LICENSE", "cmaps", "iccs", "standard_fonts", "wasm"])
  await cp(join(pkg, item), join(out, item), { recursive: true })
const qpdf = dirname(
  fileURLToPath(import.meta.resolve("@neslinesli93/qpdf-wasm")),
)
await mkdir("public/vendor/qpdf", { recursive: true })
for (const asset of ["qpdf.js", "qpdf.wasm"])
  await cp(join(qpdf, asset), join("public/vendor/qpdf", asset))
await cp(join(qpdf, "../LICENSE"), "public/vendor/qpdf/LICENSE")
