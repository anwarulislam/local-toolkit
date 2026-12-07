import Bowser from "bowser"
import type { Engine } from "../types"
export function inspectAgent(ua: string) {
  if (!ua.trim()) return {}
  const { browser, os, engine, platform } = Bowser.parse(ua),
    bot = /bot\b|crawler|spider|headlesschrome/i.test(ua),
    name = /headlesschrome/i.test(ua)
      ? "Headless Chrome"
      : browser.name || "Unknown",
    ev =
      engine.version ||
      (engine.name === "Blink" ? ua.match(/Chrome\/([\d.]+)/)?.[1] : ""),
    device = bot ? "Bot" : platform.type || "Unknown"
  return {
    Browser: [name, browser.version].filter(Boolean).join(" "),
    Engine: [engine.name, ev].filter(Boolean).join(" ") || "Unknown",
    "Operating system":
      [os.name === "macOS" ? "macOS" : os.name, os.version]
        .filter(Boolean)
        .join(" ") || "Unknown",
    "Device type": device[0].toUpperCase() + device.slice(1),
  }
}
export type KeyData = {
  key: string
  code: string
  keyCode?: number
  location?: number
  repeat?: boolean
  altKey?: boolean
  metaKey?: boolean
  shiftKey?: boolean
  ctrlKey?: boolean
}
export function inspectKey(e: KeyData) {
  if (typeof e.key !== "string" || typeof e.code !== "string")
    throw Error("Supply event.key and event.code.")
  return {
    key: e.key,
    code: e.code,
    keyCode: Number(e.keyCode) || 0,
    location:
      ["Standard", "Left", "Right", "Numpad"][e.location || 0] || "Unknown",
    modifiers:
      [
        e.ctrlKey && "Ctrl",
        e.altKey && "Alt",
        e.shiftKey && "Shift",
        e.metaKey && "Meta",
      ]
        .filter(Boolean)
        .join(" + ") || "–",
    repeat: !!e.repeat,
  }
}
type Nav = Navigator & {
  userAgentData?: {
    platform?: string
    brands?: { brand: string; version: string }[]
    getHighEntropyValues?: (v: string[]) => Promise<Record<string, unknown>>
  }
  getBattery?: () => Promise<{ level: number; charging: boolean }>
  connection?: { effectiveType?: string }
  deviceMemory?: number
}
export async function localHints(): Promise<Record<string, string>> {
  const h = (navigator as Nav).userAgentData
  if (!h) return {}
  const data =
      (await h
        .getHighEntropyValues?.([
          "platformVersion",
          "architecture",
          "model",
          "fullVersionList",
        ])
        .catch(() => ({}) as Record<string, unknown>)) || {},
    brands = (data.fullVersionList || h.brands || []) as {
      brand: string
      version: string
    }[]
  return {
    Platform: h.platform || "–",
    "Platform version": String(data.platformVersion || "–"),
    Architecture: String(data.architecture || "–"),
    Model: String(data.model || "–"),
    Brands:
      brands
        .filter((v) => !/^Not/i.test(v.brand))
        .map((v) => v.brand + " " + v.version)
        .join(", ") || "–",
  }
}
export type BrowserSections = Record<string, Record<string, string>>
export async function browserReport(): Promise<BrowserSections> {
  if (typeof window === "undefined")
    throw Error("Browser Info needs a browser window.")
  const n = navigator as Nav,
    ua = inspectAgent(n.userAgent),
    yes = (b: boolean) => (b ? "Yes" : "No"),
    mm = (s: string) => matchMedia(s).matches,
    units = (v: number) =>
      v < 1024 * 1024
        ? (v / 1024).toFixed(1) + " KB"
        : v < 1024 ** 3
          ? (v / 1024 ** 2).toFixed(1) + " MB"
          : (v / 1024 ** 3).toFixed(1) + " GB",
    c = document.createElement("canvas")
  c.width = c.height = 1
  let gpu = "Unavailable",
    gl2 = false
  try {
    const gl = c.getContext("webgl2")
    if (gl) {
      gl2 = true
      const ext = gl.getExtension("WEBGL_debug_renderer_info")
      gpu = String(
        gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
      )
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    }
  } catch {
    /* Browser privacy policy may hide GPU details. */
  }
  const enc = document.createElement("canvas")
  enc.width = enc.height = 1
  const formats = (s: string) => {
      try {
        return enc.toDataURL("image/" + s).startsWith("data:image/" + s + ";")
      } catch {
        return false
      }
    },
    [battery, storage] = await Promise.all([
      n.getBattery?.().catch(() => undefined),
      n.storage?.estimate?.().catch(() => undefined),
    ])
  const features: Record<string, boolean> = {
    "Web Workers": "Worker" in window,
    OffscreenCanvas: "OffscreenCanvas" in window,
    WebAssembly: "WebAssembly" in window,
    "WebGL 2": gl2,
    WebGPU: "gpu" in n,
    "Web Crypto": !!globalThis.crypto?.subtle,
    IndexedDB: "indexedDB" in window,
    "Service Worker": "serviceWorker" in n,
    "File System Access": "showOpenFilePicker" in window,
    "Clipboard (async)": !!n.clipboard,
    "Web Share": "share" in n,
    WebCodecs: "VideoEncoder" in window,
    "Compression Streams": "CompressionStream" in window,
    "View Transitions": "startViewTransition" in document,
    "WebP encoding": formats("webp"),
    "AVIF encoding": formats("avif"),
  }
  return {
    Browser: {
      Browser: ua.Browser || "Unknown",
      Engine: ua.Engine?.split(" ")[0] || "Unknown",
      "Operating system": ua["Operating system"] || "Unknown",
      Device: ua["Device type"] || "Unknown",
      Platform: n.userAgentData?.platform || n.platform,
      Battery: battery
        ? Math.round(100 * battery.level) +
          "%, " +
          (battery.charging ? "charging" : "discharging")
        : "Unavailable",
    },
    Screen: {
      Screen: screen.width + " × " + screen.height,
      Window: innerWidth + " × " + innerHeight,
      "Device pixel ratio": String(devicePixelRatio),
      "Color depth": screen.colorDepth + "-bit",
      "Color scheme": mm("(prefers-color-scheme: dark)") ? "Dark" : "Light",
      "Reduced motion": yes(mm("(prefers-reduced-motion: reduce)")),
      Pointer: mm("(pointer: fine)")
        ? "Mouse / trackpad (fine)"
        : mm("(pointer: coarse)")
          ? "Touch (coarse)"
          : "None",
      "HDR display": yes(mm("(dynamic-range: high)")),
    },
    System: {
      Language: n.languages.join(", "),
      "Time zone": Intl.DateTimeFormat().resolvedOptions().timeZone,
      "CPU threads": String(n.hardwareConcurrency || "Unknown"),
      "Memory (approx.)": n.deviceMemory
        ? n.deviceMemory + " GB"
        : "Unavailable",
      GPU: gpu,
      "Storage quota": storage?.quota
        ? units(storage.usage || 0) + " used of " + units(storage.quota)
        : "Unavailable",
      Connection: n.connection?.effectiveType || "Unavailable",
      Online: yes(n.onLine),
      "Cookies enabled": yes(n.cookieEnabled),
    },
    Features: Object.fromEntries(
      Object.entries(features).map(([k, v]) => [k, yes(v)]),
    ),
  }
}
export const runDiagnostic: Engine = async (input, _, id) => {
  const v =
    id === "user-agent"
      ? inspectAgent(String(input))
      : id === "keyboard-tester"
        ? inspectKey(JSON.parse(String(input)))
        : await browserReport()
  return {
    value: JSON.stringify(v, null, 2),
    mime: "application/json",
    filename: id + ".json",
  }
}
