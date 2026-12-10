import { launchTestBrowser } from "./test-browser"
import type { Options, Result } from "../src/core"
import { fileURLToPath } from "node:url"
// Provide browser codecs to Bun callers without a web server or app components.
export async function runInChromium(
  id: string,
  input: Blob | Blob[] | string,
  options: Options,
): Promise<Result> {
  const files =
    typeof input === "string" ? [] : Array.isArray(input) ? input : [input]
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
    await page.context().route("**/*", async (route) => {
      const u = route.request().url()
      const requested = new URL(u)
      if (
        id === "latex-editor" &&
        route.request().method() === "GET" &&
        requested.origin === "https://packages.siglum.org" &&
        /^\/releases\/tl2026-0cc2592f50103429\/(?:wasm\/busytex\.(?:js|wasm)|bundles\/[a-z0-9-]+\.(?:meta\.json|raw|data\.gz)|bundles\/(?:bundles|file-manifest|package-deps)\.json)$/.test(
          requested.pathname,
        ) &&
        !requested.search
      )
        return route.continue()
      if (
        requested.origin === "http://localhost" &&
        [
          "/vendor/tex/index.js",
          "/vendor/tex/worker.js",
          "/workers/office.js",
          "/vendor/office/oxidocs_wasm.js",
          "/vendor/office/engine.bin",
        ].includes(requested.pathname)
      ) {
        const file = Bun.file(
          fileURLToPath(
            new URL("../public" + requested.pathname, import.meta.url),
          ),
        )
        if (!(await file.exists())) return route.abort()
        return route.fulfill({
          contentType: requested.pathname.endsWith(".js")
            ? "text/javascript"
            : "application/octet-stream",
          body: Buffer.from(await file.arrayBuffer()),
        })
      }
      const pdfAssets: Record<string, string> = {
        "/workers/pdf-protection.js": new URL(
          "../public/workers/pdf-protection.js",
          import.meta.url,
        ).href,
        "/vendor/qpdf/qpdf.js": import.meta.resolve("@neslinesli93/qpdf-wasm"),
        "/vendor/qpdf/qpdf.wasm": new URL(
          "qpdf.wasm",
          import.meta.resolve("@neslinesli93/qpdf-wasm"),
        ).href,
      }
      if (
        requested.origin === "http://localhost" &&
        Object.hasOwn(pdfAssets, requested.pathname)
      ) {
        const file = Bun.file(fileURLToPath(pdfAssets[requested.pathname]))
        return route.fulfill({
          contentType: requested.pathname.endsWith(".wasm")
            ? "application/wasm"
            : "text/javascript",
          body: Buffer.from(await file.arrayBuffer()),
        })
      }
      if (
        requested.origin === "http://localhost" &&
        requested.pathname.startsWith("/vendor/pdfjs/")
      ) {
        const asset = requested.pathname.slice("/vendor/pdfjs/".length)
        const assetPath = /^pdf(?:\.worker)?\.min\.mjs$/.test(asset)
          ? "build/" + asset
          : /^(cmaps|iccs|standard_fonts|wasm)\/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/.test(
                asset,
              )
            ? asset
            : null
        if (!assetPath) return route.abort()
        const file = Bun.file(
          fileURLToPath(
            new URL(assetPath, import.meta.resolve("pdfjs-dist/package.json")),
          ),
        )
        if (!(await file.exists())) return route.abort()
        return route.fulfill({
          contentType: asset.endsWith(".mjs") ? "text/javascript" : file.type,
          body: Buffer.from(await file.arrayBuffer()),
        })
      }
      return u === "http://localhost/"
        ? route.fulfill({
            contentType: "text/html",
            body: "<!doctype html><title>Local tool runner</title>",
          })
        : u === "http://localhost/sdk.js"
          ? route.fulfill({ contentType: "text/javascript", body: js })
          : route.abort()
    })
    await page.goto("http://localhost/")
    const result = await page.evaluate(
      async ({ id, payload, multiple, options, textInput }) => {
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
        const value = textInput ?? (multiple ? values : (values[0] ?? ""))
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
        textInput: typeof input === "string" ? input : undefined,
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
