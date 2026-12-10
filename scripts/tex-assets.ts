// Stage the compiler integration locally. The locked TeX Live runtime is loaded on first use.
import { mkdir, cp } from "node:fs/promises"
import { dirname } from "node:path"
const out = "public/vendor/tex"
await mkdir(out, { recursive: true })
const library = Bun.fileURLToPath(import.meta.resolve("@siglum/engine"))
const built = await Bun.build({
  entrypoints: [library],
  format: "esm",
  target: "browser",
  minify: true,
  external: ["blake3-wasm/browser.js"],
})
// Siglum falls back to its built-in hash when the optional BLAKE3 module is unavailable.
if (!built.success)
  throw new AggregateError(built.logs, "Could not bundle TeX compiler")
await Bun.write(out + "/index.js", built.outputs[0])
await cp(dirname(library) + "/worker.js", out + "/worker.js")
await cp(dirname(library) + "/../LICENSE", out + "/LICENSE")
