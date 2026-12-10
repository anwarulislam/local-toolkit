import { optimize, type Config } from "svgo/browser"
import DOMPurify from "dompurify"
import type { Engine, Options } from "../types"
import { checkSize } from "./photo-geometry"
export function inspectSvg(input: string, o: Options) {
  if (input.length > 4_000_000 || /<!DOCTYPE|<!ENTITY/i.test(input))
    throw new Error("Use a static SVG up to 4 MB, without a DTD.")
  const parsed = new DOMParser().parseFromString(input, "image/svg+xml")
  if (
    parsed.documentElement.localName !== "svg" ||
    parsed.querySelector("parsererror")
  )
    throw new Error("Enter valid SVG markup.")
  const plugins: NonNullable<Config["plugins"]> = [
    "inlineStyles",
    "convertStyleToAttrs",
  ]
  if (o.comments) plugins.push("removeComments")
  if (o.metadata) plugins.push("removeMetadata")
  if (o.titles) plugins.push("removeTitle", "removeDesc")
  if (o.editor) plugins.push("removeEditorsNSData")
  if (o.groups) plugins.push("removeEmptyContainers")
  if (o.dimensions) plugins.push("removeDimensions")
  if (o.precision !== "Off")
    plugins.push(
      {
        name: "cleanupNumericValues",
        params: { floatPrecision: Number(o.precision) },
      },
      {
        name: "convertPathData",
        params: { floatPrecision: Number(o.precision) },
      },
    )
  const optimized = optimize(input, {
    plugins,
    js2svg: { pretty: !o.whitespace },
  }).data
  const cleaned = DOMPurify.sanitize(optimized, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: [
      "style",
      "script",
      "foreignObject",
      "animate",
      "set",
      "animateTransform",
      "animateMotion",
      "a",
    ],
    FORBID_ATTR: ["style"],
    PARSER_MEDIA_TYPE: "application/xhtml+xml",
  })
  const root = new DOMParser().parseFromString(
    cleaned,
    "image/svg+xml",
  ).documentElement
  if (root.localName !== "svg")
    throw new Error("No valid SVG root remains after sanitizing.")
  const elements = [root, ...root.querySelectorAll("*")],
    counts: Record<string, number> = Object.create(null)
  for (const el of elements) {
    counts[el.localName] = (counts[el.localName] || 0) + 1
    for (const name of el.getAttributeNames()) {
      const attr = el.getAttributeNode(name)!
      if (
        attr.localName === "href" &&
        !/^#[\w:.-]+$/.test(attr.value) &&
        !(
          el.localName === "image" &&
          /^data:image\/(png|jpeg|webp|gif);base64,[a-z\d+/=\s]+$/i.test(
            attr.value,
          )
        )
      )
        el.removeAttributeNode(attr)
      else if (
        /url\s*\(/i.test(attr.value) &&
        !/^url\(\s*['"]?#[\w:.-]+['"]?\s*\)$/i.test(attr.value)
      )
        el.removeAttributeNode(attr)
    }
  }
  root.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  const viewBox = root.getAttribute("viewBox") || "",
    svg = new XMLSerializer().serializeToString(root)
  return {
    svg,
    viewBox,
    width: root.getAttribute("width") || "auto",
    height: root.getAttribute("height") || "auto",
    elements: elements.length,
    counts,
    bytes: new Blob([svg]).size,
  }
}
export async function svgPng(svg: string, o: Options) {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })),
    im = new Image()
  try {
    im.src = url
    await im.decode()
    const width =
        o.scale === "Custom"
          ? Number(o.width)
          : im.naturalWidth * Number(o.scale),
      height = Math.max(
        1,
        Math.round((width * im.naturalHeight) / im.naturalWidth),
      )
    checkSize(width, height)
    const c = new OffscreenCanvas(width, height)
    c.getContext("2d")!.drawImage(im, 0, 0, width, height)
    return c.convertToBlob()
  } finally {
    URL.revokeObjectURL(url)
  }
}
export const runSvg: Engine = async (input, o, id) => {
  const r = inspectSvg(
    input instanceof Blob ? await input.text() : String(input),
    o,
  )
  if (id === "svg-to-png")
    return {
      value: await svgPng(r.svg, o),
      mime: "image/png",
      filename: "image.png",
    }
  if (id === "svg-inspector") {
    const { svg: _, ...report } = r
    return {
      value: JSON.stringify(report, null, 2),
      mime: "application/json",
      filename: "svg-report.json",
    }
  }
  return { value: r.svg, mime: "image/svg+xml", filename: "image.svg" }
}
