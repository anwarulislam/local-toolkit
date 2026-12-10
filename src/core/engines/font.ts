import { stacks } from "./font-specs"
import type { Engine, Options } from "../types"
export function family(s: string) {
  return Object.hasOwn(stacks, s)
    ? stacks[s]
    : "'" + s.replace(/[^\p{L}\p{N} ._-]/gu, "") + "'"
}
export function pairCss(o: Options) {
  return `h1, h2, h3 {\n  font-family: ${family(String(o.heading))};\n  font-size: ${Number(o.scale)}em;\n  font-weight: ${o.weight};\n  line-height: 1.1;\n}\n\nbody {\n  font-family: ${family(String(o.body))};\n  font-size: ${o.size}px;\n  line-height: ${o.height};\n}`
}
export async function fontInfo(file: Blob) {
  if (file.size > 32 * 1024 * 1024)
    throw new Error("Choose a font smaller than 32 MiB.")
  const { create } = await import("fontkit"),
    parsed = create(new Uint8Array(await file.arrayBuffer()) as Buffer),
    font = "fonts" in parsed ? parsed.fonts[0] : parsed
  return {
    family: font.familyName,
    style: font.subfamilyName,
    format: font.type,
    version: font.version,
    glyphs: font.numGlyphs,
    unitsPerEm: font.unitsPerEm,
    designer: font.getName("designer", "en") || "",
    license: font.getName("licenseDescription", "en") || font.copyright,
    characters: font.characterSet,
  }
}
export const runFont: Engine = async (input, o, id) => {
  if (id === "font-pairing") {
    if (input instanceof Blob)
      o = { ...o, heading: (await fontInfo(input)).family }
    return { value: pairCss(o), mime: "text/css", filename: "font-pair.css" }
  }
  return {
    value: JSON.stringify(await fontInfo(input as Blob), null, 2),
    mime: "application/json",
    filename: "font-info.json",
  }
}
