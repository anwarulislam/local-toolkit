import { chromium } from "playwright-core"
import type { Options, Result } from "../src/core"
import { fileURLToPath } from "node:url"
// Provide browser codecs to Bun callers without a web server or app components.
export async function runInChromium(
  id: string,
  input: Blob,
  options: Options,
): Promise<Result> {
  if (input.size > 32 * 1024 * 1024) throw new Error("File exceeds 32 MiB.")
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
  const browser = await chromium.launch({
    executablePath: Bun.env.CHROMIUM_PATH || undefined,
  })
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
      async ({ id, bytes, mime, options }) => {
        const path = "/sdk.js"
        const sdk: typeof import("../src/core") = await import(path)
        const value = new Blob(
          [Uint8Array.from(atob(bytes), (x) => x.charCodeAt(0))],
          { type: mime },
        )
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
        bytes: Buffer.from(await input.arrayBuffer()).toString("base64"),
        mime: input.type,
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
    await browser.close()
  }
}
