export default {
  output: "export",
  trailingSlash: true,
  webpack(config) {
    if (process.env.TOOLKIT_NO_BUILD_CACHE === "1") config.cache = false
    return config
  },
  images: { unoptimized: true },
}
