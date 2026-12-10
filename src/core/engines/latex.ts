import { unzipSync, zipSync, strFromU8, strToU8 } from "fflate"
import type { Engine, Options } from "../types"
export type TexFiles = Record<string, Uint8Array>
export function projectPath(s: string) {
  if (
    !s ||
    s.startsWith("/") ||
    s.split(/[\\/]/).some((v) => v === ".." || v === "." || !v) ||
    s.includes("\0") ||
    s.includes(":")
  )
    throw new Error("Use a relative project filename.")
  return s
}
export async function texFiles(
  input: string | Blob,
  main: string,
): Promise<TexFiles> {
  if (typeof input === "string") return { [projectPath(main)]: strToU8(input) }
  const bytes = new Uint8Array(await input.arrayBuffer())
  if (bytes[0] === 80 && bytes[1] === 75) {
    let total = 0,
      count = 0
    return unzipSync(bytes, {
      filter: (e) => {
        if (e.name.endsWith("/")) return false
        projectPath(e.name)
        total += e.originalSize
        if (++count > 2000 || total > 64 * 1024 * 1024)
          throw new Error("Project exceeds 2,000 files or 64 MiB.")
        return true
      },
    })
  }
  return { [projectPath((input as File).name || main)]: bytes }
}
export function zipProject(files: TexFiles) {
  return new Blob([Uint8Array.from(zipSync(files))], {
    type: "application/zip",
  })
}
export async function compileTex(
  files: TexFiles,
  o: Options,
  signal?: AbortSignal,
  progress?: (s: string) => void,
) {
  const url = "/vendor/tex/index.js",
    lib: typeof import("@siglum/engine") = await import(
      /* webpackIgnore: true */ url
    )
  const release = "https://packages.siglum.org/releases/tl2026-0cc2592f50103429"
  const compiler = new lib.SiglumCompiler({
    wasmUrl: release + "/wasm/busytex.wasm",
    jsUrl: release + "/wasm/busytex.js",
    bundlesUrl: release + "/bundles",
    ctanProxyUrl: release,
    workerUrl: "/vendor/tex/worker.js",
    xzwasmUrl: release + "/xzwasm.js",
    onProgress: (stage, detail) => progress?.(stage + " " + detail),
    enableDocCache: false,
  })
  const name = String(o.main)
  if (!Object.hasOwn(files, name)) throw new Error("Select a main .tex file.")
  const { [name]: source, ...additionalFiles } = files
  let abort = () => {}
  try {
    signal?.throwIfAborted()
    return await Promise.race([
      new Promise<never>((_, reject) => {
        abort = () => reject(new DOMException("Compile canceled", "AbortError"))
        signal?.addEventListener("abort", abort, { once: true })
      }),
      (async () => {
        await compiler.init()
        signal?.throwIfAborted()
        const result = await compiler.compile(strFromU8(source), {
          engine: String(o.engine),
          mainFile: name,
          additionalFiles,
        })
        if (!result.success)
          throw new Error(result.error + "\n" + (result.log || ""))
        return {
          value: new Blob([result.pdf], { type: "application/pdf" }),
          mime: "application/pdf",
          filename: name.replace(/\.tex$/i, "") + ".pdf",
          metrics: { Log: result.log || "" },
        }
      })(),
    ])
  } finally {
    signal?.removeEventListener("abort", abort)
    compiler.terminate()
  }
}
export const runLatex: Engine = async (input, o, _id, ctx) =>
  compileTex(
    await texFiles(input as string | Blob, String(o.main)),
    o,
    ctx?.signal,
  )
