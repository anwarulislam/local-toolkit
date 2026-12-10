import type { Engine, Options } from "../types"
async function workbook(file: File, o: Options) {
  const { default: excel } = await import("exceljs/dist/exceljs.min.js"),
    book = new excel.Workbook()
  if (/\.csv$/i.test(file.name) || file.type === "text/csv") {
    const { default: Papa } = await import("papaparse"),
      rows = Papa.parse<string[]>(await file.text(), { skipEmptyLines: true })
    if (rows.errors.some((e) => e.code !== "UndetectableDelimiter"))
      throw new Error("Invalid CSV input.")
    book.addWorksheet("Sheet 1").addRows(rows.data)
  } else await book.xlsx.load(await file.arrayBuffer())
  const names = String(o.sheets)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
  if (names.some((name) => !book.getWorksheet(name)))
    throw new Error("A selected sheet does not exist.")
  for (const sheet of [...book.worksheets]) {
    if (names.length && !names.includes(sheet.name)) {
      book.removeWorksheet(sheet.id)
      continue
    }
    Object.assign(sheet.pageSetup, {
      orientation: String(o.orientation).toLowerCase(),
      paperSize: o.paper === "A4" ? 9 : 1,
      fitToPage: !!o.fit,
      fitToWidth: o.fit ? 1 : 0,
      fitToHeight: 0,
    })
  }
  return Uint8Array.from(new Uint8Array(await book.xlsx.writeBuffer())).buffer
}
async function slidePdf(file: File, signal?: AbortSignal) {
  const [{ default: Renderer }, { jsPDF }, { svg2pdf }] = await Promise.all([
    import("pptx-browser"),
    import("jspdf"),
    import("svg2pdf.js"),
  ])
  const renderer = new Renderer()
  try {
    await renderer.load(file)
    if (!renderer.slideCount)
      throw new Error("This presentation has no slides.")
    const width = renderer.slideSize.cx / 12700,
      height = renderer.slideSize.cy / 12700,
      orientation = width > height ? "landscape" : "portrait",
      pdf = new jsPDF({ unit: "pt", format: [width, height], orientation })
    for (let i = 0; i < renderer.slideCount; i++) {
      signal?.throwIfAborted()
      if (i) pdf.addPage([width, height], orientation)
      const svg = new DOMParser().parseFromString(
        await renderer.toSvg(i),
        "image/svg+xml",
      ).documentElement
      if (svg.localName !== "svg")
        throw new Error("Could not render slide " + (i + 1))
      await svg2pdf(svg, pdf, { width, height })
    }
    return pdf.output("blob")
  } finally {
    renderer.destroy()
  }
}
export const runOffice: Engine = async (input, o, id, context) => {
  const file = input as File,
    format = id.split("-")[0],
    title = (file.name || "document").replace(/\.[^.]+$/, "")
  if (file.size > 64 * 1024 * 1024)
    throw new Error("Choose a file up to 64 MiB.")
  let value: Blob
  if (format === "pptx") value = await slidePdf(file, context?.signal)
  else {
    const bytes =
      format === "xlsx" ? await workbook(file, o) : await file.arrayBuffer()
    context?.signal?.throwIfAborted()
    value = await new Promise<Blob>((resolve, reject) => {
      const worker = new Worker("/workers/office.js", { type: "module" })
      const close = () => {
          worker.terminate()
          context?.signal?.removeEventListener("abort", abort)
        },
        abort = () => {
          close()
          reject(context?.signal?.reason)
        }
      context?.signal?.addEventListener("abort", abort, { once: true })
      worker.onmessage = ({ data }) => {
        close()
        if (data.error) reject(new Error(data.error))
        else resolve(data.value)
      }
      worker.onerror = () => {
        close()
        reject(new Error("The local Office engine could not start."))
      }
      worker.postMessage({ format, title, input: bytes }, [bytes])
    })
  }
  return { value, mime: "application/pdf", filename: title + ".pdf" }
}
