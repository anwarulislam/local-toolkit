import { mkdir, cp } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
const dist = dirname(fileURLToPath(import.meta.resolve("soundtouchjs"))),
  out = "public/vendor/soundtouch"
await mkdir(out, { recursive: true })
for (const [from, to] of [
  [join(dist, "soundtouch.js"), "soundtouch.js"],
  [join(dist, "soundtouch.js.map"), "soundtouch.js.map"],
  [join(dist, "..", "LICENSE"), "LICENSE"],
])
  await cp(from, join(out, to))
