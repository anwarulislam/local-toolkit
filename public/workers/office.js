import init, { docx_to_pdf, xlsx_to_pdf } from "/vendor/office/oxidocs_wasm.js"
self.onmessage = async ({ data }) => {
  try {
    const response = await fetch("/vendor/office/engine.bin")
    if (!response.ok) throw new Error("Could not load the local Office engine.")
    const bytes = await new Response(
      response.body.pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer()
    await init({ module_or_path: bytes })
    const input = new Uint8Array(data.input)
    const pdf =
      data.format === "docx"
        ? docx_to_pdf(input)
        : xlsx_to_pdf(input, data.title)
    self.postMessage({ value: new Blob([pdf], { type: "application/pdf" }) })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
