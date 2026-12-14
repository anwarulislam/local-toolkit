import assert from "node:assert/strict"
import { strToU8, zipSync } from "fflate"
import { PDFDocument } from "pdf-lib"
import type { Browser } from "playwright-core"

// Deliberately different colors and two unequal columns. A blank slide or
// generic chart placeholder must fail even if the PDF is otherwise valid.
function presentation() {
  const drawing = "http://schemas.openxmlformats.org/drawingml/2006"
  const relationships =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  const namespaces = `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="${drawing}/main" xmlns:r="${relationships}" xmlns:c="${drawing}/chart"`
  const rel = (kind: string, target: string) =>
    strToU8(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
    <Relationship Id="rId1" Type="${relationships}/${kind}" Target="${target}"/>
    </Relationships>`)
  const frame = (kind: string, x: number, content: string) =>
    `<p:graphicFrame><p:xfrm><a:off x="${x}" y="914400"/><a:ext cx="3657600" cy="2743200"/></p:xfrm>
    <a:graphic><a:graphicData uri="${drawing}/${kind}">${content}</a:graphicData></a:graphic></p:graphicFrame>`
  const table = `<a:tbl><a:tblGrid><a:gridCol w="3657600"/></a:tblGrid>
    <a:tr h="2743200"><a:tc><a:txBody><a:bodyPr/><a:p><a:r><a:t>Totals</a:t></a:r></a:p></a:txBody>
    <a:tcPr><a:solidFill><a:srgbClr val="E02030"/></a:solidFill></a:tcPr></a:tc></a:tr></a:tbl>`
  return Buffer.from(
    zipSync({
      "ppt/presentation.xml": strToU8(`<p:presentation ${namespaces}>
      <p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst>
      <p:sldSz cx="9144000" cy="4572000"/></p:presentation>`),
      "ppt/_rels/presentation.xml.rels": rel("slide", "slides/slide1.xml"),
      "ppt/slides/slide1.xml": strToU8(`<p:sld ${namespaces}><p:cSld><p:spTree>
      ${frame("table", 457200, table)}
      ${frame("chart", 5029200, '<c:chart r:id="rId1"/>')}
    </p:spTree></p:cSld></p:sld>`),
      "ppt/slides/_rels/slide1.xml.rels": rel("chart", "../charts/chart1.xml"),
      "ppt/charts/chart1.xml":
        strToU8(`<c:chartSpace ${namespaces}><c:chart><c:plotArea>
      <c:barChart><c:barDir val="col"/><c:ser><c:idx val="0"/><c:order val="0"/>
      <c:spPr><a:solidFill><a:srgbClr val="2040DD"/></a:solidFill></c:spPr>
      <c:cat><c:strRef><c:strCache><c:ptCount val="2"/>
      <c:pt idx="0"><c:v>A</c:v></c:pt><c:pt idx="1"><c:v>B</c:v></c:pt>
      </c:strCache></c:strRef></c:cat>
      <c:val><c:numRef><c:numCache><c:ptCount val="2"/>
      <c:pt idx="0"><c:v>2</c:v></c:pt><c:pt idx="1"><c:v>8</c:v></c:pt>
      </c:numCache></c:numRef></c:val></c:ser></c:barChart>
    </c:plotArea></c:chart></c:chartSpace>`),
    }),
  )
}

export async function checkPdfExports(browser: Browser, base: URL) {
  const p = await browser.newPage()
  const go = (id: string) => p.goto(new URL("/tools/" + id + "/", base).href)
  const download = async (name: string) => {
    const pending = p.waitForEvent("download")
    await p.getByRole("button", { name, exact: true }).click()
    const file = await pending
    return {
      name: file.suggestedFilename(),
      mimeType: "application/pdf",
      buffer: Buffer.from(await Bun.file(await file.path()).bytes()),
    }
  }
  try {
    const original = await PDFDocument.create()
    for (const text of ["Private 451", "Public 123"])
      original.addPage([240, 120]).drawText(text, { x: 20, y: 60, size: 18 })
    await go("pdf-redact")
    await p.getByLabel("Choose PDF", { exact: true }).setInputFiles({
      name: "document.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await original.save()),
    })
    await p.getByLabel("Text to redact").fill("Private 451")
    await p.getByRole("button", { name: "Mark", exact: true }).click()
    const redacted = await download("Export redacted PDF")
    assert.equal(redacted.name, "redacted.pdf")
    await go("pdf-to-text")
    await p.getByLabel("Open a local PDF").setInputFiles(redacted)
    const text = await p
      .getByRole("textbox", { name: "Extracted text" })
      .inputValue()
    assert.doesNotMatch(text, /Private|451/)
    assert.match(text, /Page 2 ---\nPublic 123/)

    await go("pptx-to-pdf")
    await p.getByLabel("Choose document").setInputFiles({
      name: "sales.pptx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      buffer: presentation(),
    })
    const slide = await download("Save as PDF")
    assert.equal(slide.name, "sales.pdf")
    await go("pdf-viewer")
    await p.getByLabel("Open a local PDF").setInputFiles(slide)
    const pixels = await p
      .getByRole("img", { name: "Page 1", exact: true })
      .evaluate(async (img: HTMLImageElement) => {
        await img.decode()
        const ctx = new OffscreenCanvas(720, 360).getContext("2d")!
        ctx.drawImage(img, 0, 0, 720, 360)
        const data = ctx.getImageData(0, 0, 720, 360).data
        let table = 0,
          short = 0,
          tall = 0
        for (let i = 0; i < data.length; i += 4) {
          const x = (i / 4) % 720
          if (x < 360 && data[i] > 190 && data[i + 1] < 70 && data[i + 2] < 80)
            table++
          if (
            x >= 360 &&
            data[i] < 100 &&
            data[i + 1] < 130 &&
            data[i + 2] > 175
          ) {
            if (x < 540) short++
            else tall++
          }
        }
        return { table, short, tall }
      })
    assert.ok(
      pixels.table > 40000 &&
        pixels.short > 800 &&
        pixels.tall > 2 * pixels.short,
      JSON.stringify(pixels),
    )
  } finally {
    await p.close()
  }
}
