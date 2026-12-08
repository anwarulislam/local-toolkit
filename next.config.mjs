import { createRequire } from "node:module"
import { dirname, relative } from "node:path"
import { fileURLToPath } from "node:url"
const require = createRequire(import.meta.url)
const root = dirname(fileURLToPath(import.meta.url))
const decodeEntityEntry = require.resolve("decode-named-character-reference")
export default {
  output: "export",
  trailingSlash: true,
  turbopack: {
    root,
    resolveAlias: {
      // Markdown entity parsing also runs in Web Workers without a document.
      "decode-named-character-reference": `./${relative(root, decodeEntityEntry).replaceAll("\\", "/")}`,
    },
  },
  webpack(config) {
    if (process.env.TOOLKIT_NO_BUILD_CACHE === "1") config.cache = false
    // Markdown entity parsing also runs in Web Workers without a document.
    config.resolve.alias["decode-named-character-reference$"] =
      decodeEntityEntry
    return config
  },
  images: { unoptimized: true },
}
