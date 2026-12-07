import {
  PDFDocument,
  PDFDict,
  PDFStream,
  PDFRawStream,
  PDFName,
  PDFRef,
  PDFString,
  PDFHexString,
  PDFArray,
  PDFNumber,
  decodePDFRawStream,
  type PDFObject,
} from "pdf-lib"
import type { Engine } from "../types"
const key = PDFName.of.bind(PDFName)
const text = (v?: PDFObject) =>
  v instanceof PDFName || v instanceof PDFString || v instanceof PDFHexString
    ? v.decodeText()
    : (v?.toString() ?? "")
const number = (v?: PDFObject) => (v instanceof PDFNumber ? v.asNumber() : 0)
const asDict = (v?: PDFObject) =>
  v instanceof PDFStream ? v.dict : v instanceof PDFDict ? v : undefined
const safeDate = (f: () => Date | undefined) => {
  try {
    return f()?.toISOString() ?? ""
  } catch {
    return ""
  }
}
export function byteLabel(n: number) {
  if (n < 1024) return n + " B"
  if (n < 1048576) return (n / 1024).toFixed(1) + " KB"
  return (n / 1048576).toFixed(1) + " MB"
}
function paper(w: number, h: number) {
  const a = Math.min(w, h),
    b = Math.max(w, h)
  for (const [name, x, y] of [
    ["A4", 595.28, 841.89],
    ["Letter", 612, 792],
    ["Legal", 612, 1008],
    ["A3", 841.89, 1190.55],
    ["A5", 419.53, 595.28],
    ["Tabloid", 792, 1224],
  ] as const)
    if (Math.abs(a - x) < 2 && Math.abs(b - y) < 2) return name
  return (
    Math.round((a * 25.4) / 72) + " × " + Math.round((b * 25.4) / 72) + " mm"
  )
}
async function open(file: Blob) {
  if (!file.size || file.size > 96 * 1024 * 1024)
    throw new Error("Choose a PDF up to 96 MiB.")
  const bytes = new Uint8Array(await file.arrayBuffer())
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  return {
    doc,
    bytes,
    version:
      /%PDF-(\d+\.\d+)/.exec(
        new TextDecoder().decode(bytes.subarray(0, 1024)),
      )?.[1] ?? "Unknown",
  }
}
function details(doc: PDFDocument) {
  return {
    title: doc.getTitle() ?? "",
    author: doc.getAuthor() ?? "",
    subject: doc.getSubject() ?? "",
    keywords: doc.getKeywords() ?? "",
    creator: doc.getCreator() ?? "",
    producer: doc.getProducer() ?? "",
  }
}
function toolsFor(doc: PDFDocument) {
  const ctx = doc.context,
    lookup = (v?: PDFObject) => (v ? ctx.lookup(v) : undefined),
    get = (d: PDFDict | undefined, k: string) => lookup(d?.get(key(k))),
    arr = (v?: PDFObject) => (v instanceof PDFArray ? v.asArray() : [])
  return { ctx, lookup, get, arr }
}
function attachments(doc: PDFDocument) {
  const { lookup, get, arr } = toolsFor(doc),
    out: {
      name: string
      mime: string
      description: string
      size: number
      data: PDFRawStream
    }[] = [],
    visited = new Set<PDFDict>(),
    files = new Set<PDFDict>()
  const add = (v?: PDFObject, alt = "attachment") => {
    const d = asDict(lookup(v))
    if (!d || files.has(d)) return
    files.add(d)
    const ef = asDict(get(d, "EF")),
      data = get(ef, "UF") ?? get(ef, "F")
    if (!(data instanceof PDFRawStream)) return
    const name = text(get(d, "UF") ?? get(d, "F")) || alt,
      params = asDict(get(data.dict, "Params"))
    out.push({
      name,
      mime: text(get(data.dict, "Subtype")) || "application/octet-stream",
      description: text(get(d, "Desc")),
      size: number(get(params, "Size")),
      data,
    })
  }
  const walk = (d?: PDFDict, depth = 0) => {
    if (!d || visited.has(d) || depth > 128) return
    visited.add(d)
    const ns = arr(get(d, "Names"))
    for (let i = 0; i + 1 < ns.length; i += 2) add(ns[i + 1], text(ns[i]))
    for (const kid of arr(get(d, "Kids"))) walk(asDict(lookup(kid)), depth + 1)
  }
  walk(asDict(get(asDict(get(doc.catalog, "Names")), "EmbeddedFiles")))
  for (const v of arr(get(doc.catalog, "AF"))) add(v)
  for (const pg of doc.getPages())
    for (const a of arr(pg.node.Annots())) add(get(asDict(lookup(a)), "FS"))
  return out
}
export async function auditPdf(file: Blob) {
  const { doc, version } = await open(file),
    { ctx, lookup, get, arr } = toolsFor(doc),
    objects = ctx.enumerateIndirectObjects()
  const pageContents = new Set<PDFObject>(),
    embeddedFonts = new Map<PDFObject, string>(),
    fonts = new Map<
      PDFDict,
      {
        name: string
        type: string
        embedded: boolean
        subset: boolean
        encoding: string
        pages: number[]
      }
    >(),
    annotations: Record<string, number> = Object.create(null),
    colorSpaces: Record<string, number> = Object.create(null)
  const pages = doc.getPages().map((pg, i) => {
    const p = i + 1,
      resources = pg.node.Resources(),
      visited = new Set<PDFDict>()
    function readResources(d?: PDFDict) {
      if (!d || visited.has(d) || visited.size >= 10000) return
      visited.add(d)
      const fs = asDict(get(d, "Font"))
      for (const [, ref] of fs?.entries() ?? []) {
        const f = asDict(lookup(ref))
        if (!f) continue
        let font = fonts.get(f)
        if (!font) {
          const descendant = asDict(lookup(arr(get(f, "DescendantFonts"))[0])),
            descriptor = asDict(get(descendant ?? f, "FontDescriptor")),
            name = text(get(f, "BaseFont") ?? get(descriptor, "FontName")),
            file =
              get(descriptor, "FontFile") ??
              get(descriptor, "FontFile2") ??
              get(descriptor, "FontFile3")
          if (file) embeddedFonts.set(file, name)
          font = {
            name: name || "Unnamed",
            type: text(get(f, "Subtype")),
            embedded: !!file || text(get(f, "Subtype")) === "Type3",
            subset: /^[A-Z]{6}\+/.test(name),
            encoding:
              text(
                get(f, "Encoding") instanceof PDFDict
                  ? get(asDict(get(f, "Encoding")), "BaseEncoding")
                  : get(f, "Encoding"),
              ) || "—",
            pages: [],
          }
          fonts.set(f, font)
        }
        if (!font.pages.includes(p)) font.pages.push(p)
      }
      for (const [, r] of asDict(get(d, "XObject"))?.entries() ?? []) {
        const xo = asDict(lookup(r))
        if (text(get(xo, "Subtype")) === "Form")
          readResources(asDict(get(xo, "Resources")))
      }
    }
    readResources(resources)
    const contents = get(pg.node, "Contents")
    for (const c of contents instanceof PDFArray ? arr(contents) : [contents]) {
      const obj = lookup(c)
      if (obj) pageContents.add(obj)
    }
    for (const ann of arr(pg.node.Annots())) {
      const name = text(get(asDict(lookup(ann)), "Subtype")) || "Unknown"
      annotations[name] = (annotations[name] ?? 0) + 1
    }
    const { width: w, height: h } = pg.getSize(),
      rot = ((pg.getRotation().angle % 360) + 360) % 360,
      box = (b: { width: number; height: number }) =>
        Math.round(b.width) + "×" + Math.round(b.height)
    return {
      page: p,
      width: +w.toFixed(2),
      height: +h.toFixed(2),
      paper: paper(w, h),
      orientation:
        (rot % 180 ? h : w) > (rot % 180 ? w : h) ? "landscape" : "portrait",
      rotation: rot,
      media: box(pg.getMediaBox()),
      crop: box(pg.getCropBox()),
    }
  })
  const groups: Record<string, { bytes: number; count: number }> = {},
    images: {
      index: number
      width: number
      height: number
      encoding: string
      size: number
    }[] = [],
    fontFiles: { name: string; size: number }[] = []
  let streams = 0,
    javascript = false,
    linearized = false
  for (const [, o] of objects) {
    const d = asDict(o)
    if (text(get(d, "S")) === "JavaScript" || d?.has(key("JS")))
      javascript = true
    if (d?.has(key("Linearized"))) linearized = true
    if (!(o instanceof PDFRawStream)) continue
    const size = o.getContentsSize()
    streams += size
    let group = "Other streams"
    if (text(get(d, "Subtype")) === "Image") {
      group = "Images"
      const color = get(d, "ColorSpace"),
        cs =
          text(
            color instanceof PDFArray ? lookup(color.asArray()[0]) : color,
          ) || "Unspecified"
      colorSpaces[cs] = (colorSpaces[cs] ?? 0) + 1
      const filter = get(d, "Filter")
      images.push({
        index: images.length + 1,
        width: number(get(d, "Width")),
        height: number(get(d, "Height")),
        encoding:
          filter instanceof PDFArray
            ? filter
                .asArray()
                .map((x) => text(lookup(x)))
                .join(", ")
            : text(filter) || "Unfiltered",
        size,
      })
    } else if (embeddedFonts.has(o)) {
      group = "Embedded fonts"
      fontFiles.push({ name: embeddedFonts.get(o)!, size })
    } else if (pageContents.has(o)) group = "Page content"
    else if (text(get(d, "Type")) === "Metadata") group = "Metadata"
    const g = (groups[group] ??= { bytes: 0, count: 0 })
    g.bytes += size
    g.count++
  }
  groups["Structure & overhead"] = {
    bytes: Math.max(0, file.size - streams),
    count: 0,
  }
  const embedded = attachments(doc).map(
      ({ name, mime, description, size }) => ({
        name,
        mime,
        description,
        size,
      }),
    ),
    hasForm = doc.catalog.has(key("AcroForm"))
  return {
    size: file.size,
    version,
    metadata: details(doc),
    created: safeDate(() => doc.getCreationDate()),
    modified: safeDate(() => doc.getModificationDate()),
    xmp: doc.catalog.has(key("Metadata")),
    pages,
    fonts: [...fonts.values()],
    attachments: embedded,
    images: images.sort((a, b) => b.size - a.size),
    annotations,
    colorSpaces,
    groups: Object.entries(groups).sort((a, b) => b[1].bytes - a[1].bytes),
    fontFiles: fontFiles.sort((a, b) => b.size - a.size),
    objects: objects.length,
    encrypted: doc.isEncrypted,
    fields: hasForm ? doc.getForm().getFields().length : 0,
    javascript,
    tagged: doc.catalog.has(key("StructTreeRoot")),
    linearized,
  }
}
export type PdfAudit = Awaited<ReturnType<typeof auditPdf>>
export const runPdfAudit: Engine = async (input, o) => {
  const file = input as File,
    name = file.name || "document.pdf"
  if (o.action === "Inspect") {
    const data = await auditPdf(file)
    return {
      value: JSON.stringify(data, null, 2),
      filename: name.replace(/\.pdf$/i, "") + "-report.json",
      mime: "application/json",
      metrics: { pages: data.pages.length },
    }
  }
  const { doc } = await open(file),
    { ctx } = toolsFor(doc)
  if (o.action === "Extract attachment") {
    const all = attachments(doc),
      f =
        all.find((f) => f.name === o.attachment) ||
        (!o.attachment ? all[0] : undefined)
    if (!f) throw new Error("Embedded attachment not found.")
    if (f.size > 96 * 1024 * 1024) throw new Error("Attachment exceeds 96 MiB.")
    const data = decodePDFRawStream(f.data).decode()
    if (data.length > 96 * 1024 * 1024)
      throw new Error("Attachment exceeds 96 MiB.")
    return {
      value: new Blob([Uint8Array.from(data)], { type: f.mime }),
      filename: f.name.split(/[\\/]/).pop() || "attachment",
      mime: f.mime,
    }
  }
  const info = ctx.trailerInfo.Info
  if (o.action === "Remove metadata") {
    for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
      const d = asDict(obj)
      if (text(d?.get(key("Type"))) === "Metadata") ctx.delete(ref)
      else d?.delete(key("Metadata"))
    }
    doc.catalog.delete(key("Metadata"))
    if (info instanceof PDFRef) ctx.delete(info)
    delete ctx.trailerInfo.Info
  } else {
    doc.setTitle(String(o.title))
    doc.setAuthor(String(o.author))
    doc.setSubject(String(o.subject))
    doc.setKeywords(
      String(o.keywords)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    )
    doc.setCreator(String(o.creator))
    doc.setProducer(String(o.producer))
    doc.setModificationDate(new Date())
  }
  return {
    value: new Blob(
      [Uint8Array.from(await doc.save({ updateFieldAppearances: false }))],
      { type: "application/pdf" },
    ),
    filename:
      o.action === "Remove metadata"
        ? name.replace(/\.pdf$/i, "") + "-clean.pdf"
        : name,
    mime: "application/pdf",
  }
}
