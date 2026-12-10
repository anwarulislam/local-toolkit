/* global importScripts, Module */
importScripts("/vendor/qpdf/qpdf.js")
self.onmessage = async ({ data }) => {
  try {
    const pdf = await Module({
      locateFile: () => "/vendor/qpdf/qpdf.wasm",
      print: () => {},
      printErr: () => {},
    })
    pdf.FS.writeFile(
      "/input.pdf",
      new Uint8Array(await data.file.arrayBuffer()),
    )
    const code = pdf.callMain(data.args)
    if (code !== 0 && code !== 3)
      throw new Error(
        "Could not process the PDF. Check its current password and file format.",
      )
    const bytes = pdf.FS.readFile("/output.pdf")
    self.postMessage({ value: new Blob([bytes], { type: "application/pdf" }) })
  } catch (e) {
    self.postMessage({ error: e.message || "Could not process the PDF." })
  }
}
