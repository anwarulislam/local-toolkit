import { launchTestBrowser } from "./test-browser"
import type { Options, Result } from "../src/core"
import { fileURLToPath } from "node:url"
// Provide browser codecs to Bun callers without a web server or app components.
export async function runInChromium(
  id: string,
  input: Blob | Blob[],
  options: Options,
): Promise<Result> {
  const files = Array.isArray(input) ? input : [input]
  if (
    files.length > 100 ||
    files.reduce((sum, f) => sum + f.size, 0) > 96 * 1024 * 1024
  )
    throw new Error("Browser jobs support up to 100 files and 96 MiB.")
  const build = await Bun.build({
    entrypoints: [
      fileURLToPath(new URL("../src/core/index.ts", import.meta.url)),
    ],
    target: "browser",
    format: "esm",
  })
  if (!build.success)
    throw new Error("Could not build the local toolkit module.")
  const js = await build.outputs[0].text()
  const { browser, close } = await launchTestBrowser()
  try {
    const page = await browser.newPage()
    await page.route("**/*", (route) => {
      const u = route.request().url()
      return u === "http://toolkit.local/"
        ? route.fulfill({
            contentType: "text/html",
            body: "<!doctype html><title>Local tool runner</title>",
          })
        : u === "http://toolkit.local/sdk.js"
          ? route.fulfill({ contentType: "text/javascript", body: js })
          : route.abort()
    })
    await page.goto("http://toolkit.local/")
    const result = await page.evaluate(
      async ({ id, payload, multiple, options }) => {
        const path = "/sdk.js"
        const sdk: typeof import("../src/core") = await import(path)
        const values = payload.map(
          ({ bytes, mime, name }) =>
            new File(
              [Uint8Array.from(atob(bytes), (x) => x.charCodeAt(0))],
              name,
              { type: mime },
            ),
        )
        const value = multiple ? values : values[0]
        const r = await sdk.runTool(id, value, options)
        if (typeof r.value === "string")
          return { ...r, value: r.value, binary: false }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader()
          reader.onload = () => resolve(String(reader.result))
          reader.onerror = () => reject(reader.error)
          reader.readAsDataURL(r.value as Blob)
        })
        return {
          ...r,
          value: dataUrl.slice(dataUrl.indexOf(",") + 1),
          binary: true,
        }
      },
      {
        id,
        multiple: Array.isArray(input),
        payload: await Promise.all(
          files.map(async (f, i) => ({
            bytes: Buffer.from(await f.arrayBuffer()).toString("base64"),
            mime: f.type,
            name: (f as File).name || "image-" + (i + 1),
          })),
        ),
        options,
      },
    )
    return {
      ...result,
      value: result.binary
        ? new Blob([Buffer.from(result.value, "base64")], { type: result.mime })
        : result.value,
    }
  } finally {
    await close()
  }
}
