import { createRequire } from "node:module"
const require = createRequire(import.meta.url)
export default {
  output: "export",
  trailingSlash: true,
  webpack(config) {
    if (process.env.TOOLKIT_NO_BUILD_CACHE === "1") config.cache = false
    // Markdown entity parsing also runs in Web Workers without a document.
    config.resolve.alias["decode-named-character-reference$"] =
      require.resolve("decode-named-character-reference")
    return config
  },
  images: { unoptimized: true },
}
