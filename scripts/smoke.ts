import { checkShortcuts } from "./check-shortcuts"
import { checkPdfExports } from "./check-pdf-exports"
import { checkPhoto } from "./check-photo"
import { checkIconKit } from "./check-icon-kit"
import { checkImageMeta } from "./check-image-meta"
import { checkRequests } from "./check-requests"
import { checkPlayground } from "./check-playground"
import { checkDiagnostics } from "./check-diagnostics"
import { checkDataGrid } from "./check-data-grid"
import { checkJsonStudio } from "./check-json-studio"
import { checkMock } from "./check-mock"
import { checkScience } from "./check-science"
import { checkZones } from "./check-zones"
import { checkEstimates } from "./check-estimates"
import { checkNetwork } from "./check-network"
import { checkKeygen } from "./check-keygen"
import { checkPrivacy } from "./check-privacy"
import { checkToken } from "./check-token"
import { checkBase64 } from "./check-base64"
import { checkCipher } from "./check-cipher"
import { checkReferences } from "./check-references"
import { checkGitTools } from "./check-git-tools"
import { checkSqlBuild } from "./check-sql-build"
import { checkRegex } from "./check-regex"
import { checkClean } from "./check-clean"
import { checkMarkdown } from "./check-markdown"
import { checkSourceFormat } from "./check-source-format"
import { checkMeasure } from "./check-measure"
import { checkBackgrounds } from "./check-backgrounds"
import { checkStyles } from "./check-styles"
import { checkCapture } from "./check-capture"
import { checkGif } from "./check-gif"
import { checkVideoEdit } from "./check-video-edit"
import { checkVideoFrames } from "./check-video-frames"
import { checkAudioAnalysis } from "./check-audio-analysis"
import { checkAudioEdit } from "./check-audio-edit"
import { checkAudioFx } from "./check-audio-fx"
import { checkUrlTools } from "./check-url-tools"
import { checkCompose } from "./check-compose"
import { checkTransform } from "./check-transform"
import { checkClocks } from "./check-clocks"
import { checkCalendar } from "./check-calendar"
import { checkNumberLab } from "./check-number-lab"
import { checkDraw } from "./check-draw"
import { checkPdfLayout } from "./check-pdf-layout"
import { checkPdfStamp } from "./check-pdf-stamp"
import { checkFrames } from "./check-frames"
import { checkMatte } from "./check-matte"
import { checkQr } from "./check-qr"
import { checkPdfAudit } from "./check-pdf-audit"
import { checkComparison } from "./check-comparison"
import { checkPostCount } from "./check-post-count"
import { checkJsonTools } from "./check-json-tools"
import { checkSocialArt } from "./check-social-art"
import { checkBusiness } from "./check-business"
import { checkCodecs, checkTextStyles } from "./check-codecs"
import { checkWorksheets } from "./check-worksheets"
import { checkPdfRender } from "./check-pdf-render"
import { checkEffects } from "./check-effects"
import { checkNavigation } from "./check-navigation"
import {
  checkBatch,
  checkBatchConverter,
  checkBatchCompressor,
} from "./check-batch"
import { checkLibrary } from "./check-library"
import { liveIds } from "../src/core/manifest"
import { collections } from "../src/catalog"
import { launchTestBrowser } from "./test-browser"
import assert from "node:assert/strict"
import { startPreview } from "./preview"
const server = await startPreview(0)
const { browser, close } = await launchTestBrowser()
try {
  const routes = [
    "/",
    ...liveIds.map((id) => "/tools/" + id + "/"),
    ...collections.map((c) => "/" + c.id + "/"),
    "/settings/",
    "/contact/",
    "/favorites/",
    "/recent/",
    "/privacy/",
    "/sdk/index.js",
  ]
  for (const path of routes) {
    const response = await fetch(new URL(path, server.url), { method: "HEAD" })
    assert.equal(response.status, 200, path)
  }
  const page = await browser.newPage()
  const external: string[] = []
  await page.context().route(/^https?:/, (route) => {
    const url = new URL(route.request().url())
    if (url.origin === server.url.origin) return route.continue()
    external.push(url.host)
    return route.abort()
  })

  const failures: string[] = []
  page.on("pageerror", (e) => failures.push(page.url() + " " + e.message))
  await page.goto(new URL("/tools/json-formatter/", server.url).href)
  await page.getByLabel("Source text").fill('{"number":9007199254740993}')
  await page.getByRole("button", { name: "Run tool" }).click()
  const value = await page.getByTestId("result").innerText({ timeout: 10000 })
  assert.equal(value, '{\n  "number": 9007199254740993\n}')
  const down = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download" }).click()
  const dl = await down
  assert.equal(dl.suggestedFilename(), "result.json")
  assert.equal(await Bun.file((await dl.path())!).text(), value)
  await page.getByLabel("Source text").fill("{oops")
  await page.getByRole("button", { name: "Run tool" }).click()
  assert.match(
    await page.locator("main").getByRole("alert").innerText(),
    /Line 1/,
  )
  assert.equal(
    (await page.goto(new URL("/missing-page/", server.url).href))?.status(),
    404,
  )
  await page.goto(new URL("/tools/image-compress/", server.url).href)
  const fixture = await page.evaluate(() => {
    const c = document.createElement("canvas")
    c.width = 160
    c.height = 80
    const ctx = c.getContext("2d")!
    ctx.fillStyle = "#447722"
    ctx.fillRect(0, 0, 160, 80)
    return c.toDataURL("image/png").split(",")[1]
  })
  await page.getByLabel("Open a local file").setInputFiles({
    name: "sample.png",
    mimeType: "image/png",
    buffer: Buffer.from(fixture, "base64"),
  })
  await page
    .getByRole("group", { name: "Output format", exact: true })
    .getByRole("button", { name: "JPEG", exact: true })
    .click()
  await page.getByLabel("Comparison divider").waitFor()
  const imageDownload = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download" }).click()
  const imageFile = await imageDownload
  const imageBytes = new Uint8Array(
    await Bun.file((await imageFile.path())!).arrayBuffer(),
  )
  assert.deepEqual(imageBytes.slice(0, 3), new Uint8Array([255, 216, 255]))
  assert.equal(imageFile.suggestedFilename(), "result.jpg")
  assert.deepEqual(
    await page
      .getByAltText("Processed result")
      .evaluate(async (img: HTMLImageElement) => {
        await img.decode()
        return [img.naturalWidth, img.naturalHeight]
      }),
    [160, 80],
  )

  await page.getByRole("button", { name: "Add to favorites" }).click()
  await page.goto(new URL("/favorites/", server.url).href)
  await page
    .locator("main")
    .getByRole("link", { name: /Image Compressor/ })
    .waitFor()
  await page.goto(new URL("/recent/", server.url).href)
  await page
    .locator("main")
    .getByRole("link", { name: /Image Compressor/ })
    .waitFor()
  await page.keyboard.press("Control+k")
  await page
    .getByPlaceholder("Search tools, categories, recent files…")
    .fill("json formatter")
  await page.keyboard.press("Enter")
  await page.waitForURL("**/tools/json-formatter/")
  await page.goto(new URL("/settings/", server.url).href)
  await page.getByRole("radio", { name: "Dark", exact: true }).click()
  await page.waitForFunction(() =>
    document.documentElement.classList.contains("dark"),
  )
  await page.getByRole("button", { name: "Erase all local data" }).click()
  await page.getByRole("button", { name: "Erase everything" }).click()
  await page.goto(new URL("/favorites/", server.url).href)
  await page.getByRole("heading", { name: "No favorites yet" }).waitFor()
  const moduleResults = await page.evaluate(async () => {
    const path = "/sdk/index.js"
    const sdk: typeof import("../src/core") = await import(path)
    return [
      sdk.liveIds.length,
      (await sdk.runTool("word-counter", "a b c")).value,
      (await sdk.runTool("contrast-checker")).value,
    ]
  })
  assert.deepEqual(moduleResults, [
    (await import("../src/core")).liveIds.length,
    "3",
    "21.00:1",
  ])
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(server.url.href)
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )

  await page.getByLabel("Choose local files").setInputFiles({
    name: "roundtrip.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"handoff":true}'),
  })
  await page.getByRole("button", { name: "Open tool", exact: true }).click()
  await page.waitForURL("**/tools/json-formatter/")
  await page.waitForFunction(() =>
    document.querySelector("textarea")?.value.includes("handoff"),
  )
  await page.getByRole("button", { name: "Run tool" }).click()
  assert.equal(
    JSON.parse(await page.getByTestId("result").innerText()).handoff,
    true,
  )
  await page.goto(new URL("/tools/tone-generator/", server.url).href)
  await page.getByRole("button", { name: "Show tool options" }).click()
  await page
    .getByRole("spinbutton", { name: "Duration (seconds)", exact: true })
    .fill("1")
  await page.getByRole("button", { name: "Close", exact: true }).click()
  await page.getByRole("button", { name: "Run tool" }).click()
  await page.waitForFunction(
    () => document.querySelector("audio")?.duration === 1,
  )
  // Open the uploader from outside the dashboard. The file is handed to Studio once.
  await page.setViewportSize({ width: 1360, height: 900 })
  await page.goto(new URL("/settings/", server.url).href)
  assert.match(await page.title(), /Local Toolkit/)
  for (const mod of ["ctrlKey", "metaKey"]) {
    assert.equal(
      await page.evaluate(
        (m) =>
          window.dispatchEvent(
            new KeyboardEvent("keydown", {
              key: "o",
              [m]: true,
              cancelable: true,
            }),
          ),
        mod,
      ),
      true,
    )
  }
  await page.getByRole("button", { name: "Open files", exact: true }).click()
  const uploader = page.getByRole("dialog", { name: "Open files" })
  await uploader.getByLabel("Choose local files").setInputFiles({
    name: "Screenshot.png",
    mimeType: "image/png",
    buffer: Buffer.from(fixture, "base64"),
  })
  await uploader
    .getByRole("button", { name: "Screenshot Studio", exact: true })
    .click()
  await page.waitForURL("**/tools/screenshot-studio/")
  const inspector = page.getByRole("complementary", {
    name: "Screenshot Studio options",
  })
  await inspector.waitFor()
  const geometry = await page.evaluate(() => {
    const rect = (selector: string) =>
      document.querySelector(selector)!.getBoundingClientRect()
    const nav = rect(".app-sidebar"),
      header = rect(".bench-header"),
      side = rect(".bench-inspector"),
      rail = rect(".mode-rail"),
      main = rect(".bench-stage"),
      status = rect(".bench-status")
    return [
      nav.width,
      header.x,
      header.height,
      side.width,
      side.right,
      side.top,
      rail.width,
      main.right === side.left,
      status.height,
      status.bottom,
      document
        .querySelector("main")!
        .contains(document.querySelector(".bench-inspector")),
    ]
  })
  assert.deepEqual(geometry, [
    248,
    248,
    56,
    288,
    1360,
    56,
    56,
    true,
    28,
    900,
    false,
  ])
  // Scrolling a long inspector must leave the canvas and document in place.
  await page.setViewportSize({ width: 1360, height: 660 })
  assert.equal(
    await inspector.evaluate((side) => {
      const stage = document.querySelector(".bench-stage")!,
        start = stage.getBoundingClientRect().top
      side.scrollTop = 100
      const ok =
        side.scrollTop > 0 &&
        stage.getBoundingClientRect().top === start &&
        window.scrollY === 0
      side.scrollTop = 0
      return ok
    }),
    true,
  )
  await page.setViewportSize({ width: 1360, height: 900 })
  const rendered = page.getByAltText("Screenshot preview")
  await rendered.waitFor()
  assert.ok(
    (await inspector.boundingBox())!.x > (await rendered.boundingBox())!.x,
  )
  await inspector
    .getByRole("group", { name: "Window frame", exact: true })
    .getByRole("button", { name: "None", exact: true })
    .click()
  await inspector
    .getByRole("group", { name: "Canvas aspect", exact: true })
    .getByRole("button", { name: "1:1", exact: true })
    .click()
  await inspector.getByLabel("Padding (%)", { exact: true }).fill("10")
  await inspector
    .getByRole("group", { name: "Background style", exact: true })
    .getByRole("button", { name: "Solid", exact: true })
    .click()
  await inspector.getByLabel("Start color", { exact: true }).fill("#db3322")
  await page.waitForFunction(() => {
    const img = document.querySelector<HTMLImageElement>("img.studio-preview")
    return img?.naturalWidth === 192 && img.naturalHeight === 192
  })
  const downloadShot = page.waitForEvent("download")
  await page.getByRole("button", { name: "Export screenshot" }).click()
  await page
    .getByRole("dialog", { name: "Export image" })
    .getByRole("button", { name: "Download" })
    .click()
  const exported = await downloadShot
  assert.equal(exported.suggestedFilename(), "screenshot.png")
  const bytes = await Bun.file((await exported.path())!).arrayBuffer()
  assert.equal(new DataView(bytes).getUint32(16), 192)
  assert.equal(new DataView(bytes).getUint32(20), 192)
  const pixels = await page.evaluate(async (b) => {
    const img = await createImageBitmap(
      new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))]),
    )
    const ctx = new OffscreenCanvas(img.width, img.height).getContext("2d")!
    ctx.drawImage(img, 0, 0)
    img.close()
    return [
      [0, 0],
      [96, 96],
    ].map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data))
  }, Buffer.from(bytes).toString("base64"))
  assert.deepEqual(pixels, [
    [219, 51, 34, 255],
    [68, 119, 34, 255],
  ])
  await page.getByRole("button", { name: "Undo", exact: true }).click()
  assert.notEqual(
    await inspector.getByLabel("Start color", { exact: true }).inputValue(),
    "#db3322",
  )
  await page.getByRole("button", { name: "Redo", exact: true }).click()
  assert.equal(
    await inspector.getByLabel("Start color", { exact: true }).inputValue(),
    "#db3322",
  )
  await page
    .getByRole("navigation", { name: "Screenshot editing modes" })
    .getByRole("button", { name: "Select", exact: true })
    .click()
  await inspector.getByLabel("Annotation tool", { exact: true }).click()
  await page.getByRole("option", { name: "Cover", exact: true }).click()
  await inspector.getByRole("button", { name: "Add annotation" }).click()
  // Move the new cover with the keyboard-accessible source coordinates.
  await inspector.getByLabel("Left (%)", { exact: true }).fill("40")
  await inspector.getByLabel("Top (%)", { exact: true }).fill("45")
  const annotatedDownload = page.waitForEvent("download")
  await page.getByRole("button", { name: "Export screenshot" }).click()
  await page
    .getByRole("dialog", { name: "Export image" })
    .getByRole("button", { name: "Download" })
    .click()
  const artifact = await annotatedDownload
  const covered = await page.evaluate(
    async (b) => {
      const image = await createImageBitmap(
        new Blob([Uint8Array.from(atob(b), (v) => v.charCodeAt(0))]),
      )
      const ctx = new OffscreenCanvas(image.width, image.height).getContext(
        "2d",
      )!
      ctx.drawImage(image, 0, 0)
      image.close()
      return Array.from(ctx.getImageData(96, 96, 1, 1).data)
    },
    Buffer.from(
      await Bun.file((await artifact.path())!).arrayBuffer(),
    ).toString("base64"),
  )
  assert.deepEqual(covered, [23, 23, 23, 255])

  await page.getByRole("button", { name: "New screenshot" }).click()
  await page
    .getByRole("main")
    .getByText("Drop or paste a screenshot", { exact: true })
    .waitFor()
  assert.equal(await inspector.count(), 0)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByLabel("Open a local file").setInputFiles({
    name: "mobile.png",
    mimeType: "image/png",
    buffer: Buffer.from(fixture, "base64"),
  })
  const sheet = page.getByRole("dialog", { name: "Screenshot Studio options" })
  assert.equal(await sheet.count(), 0)
  await page.getByRole("button", { name: "Show tool options" }).click()
  await sheet.waitFor()
  await sheet
    .getByRole("group", { name: "Window frame", exact: true })
    .getByRole("button", { name: "Phone", exact: true })
    .click()
  await sheet.getByRole("button", { name: "Back to workspace" }).click()
  await rendered.waitFor()
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  await page.getByRole("button", { name: "Open files", exact: true }).click()
  await uploader.getByLabel("Choose local files").setInputFiles({
    name: "replacement.png",
    mimeType: "image/png",
    buffer: Buffer.from(fixture, "base64"),
  })
  await uploader
    .getByRole("button", { name: "Screenshot Studio", exact: true })
    .click()
  assert.equal(await sheet.count(), 0)
  await page.getByRole("button", { name: "Show tool options" }).click()
  await sheet.waitFor()
  await sheet.getByRole("button", { name: "Back to workspace" }).click()
  await page.getByAltText("Screenshot preview").waitFor()
  await page.waitForFunction(() =>
    document
      .querySelector(".bench-status")
      ?.textContent?.includes("replacement.png"),
  )
  // Paste on an unfocused resizer canvas, scale and inspect the downloaded PNG.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(new URL("/tools/image-resize/", server.url).href)
  await page.getByLabel("Open a local file").waitFor({ state: "attached" })
  // Wait for hydration before sending a programmatic clipboard event.
  await page.getByRole("button", { name: "Related tools" }).click()
  await page.getByRole("dialog", { name: "Related tools" }).waitFor()
  await page.keyboard.press("Escape")
  await page.getByRole("dialog").waitFor({ state: "detached" })
  await page.evaluate((b) => {
    const data = new DataTransfer()
    data.items.add(
      new File(
        [Uint8Array.from(atob(b), (ch) => ch.charCodeAt(0))],
        "source.png",
        { type: "image/png" },
      ),
    )
    document.body.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    )
  }, fixture)
  const resize = page.getByRole("complementary", {
    name: "Image Resizer options",
  })
  await resize.getByRole("button", { name: "50%", exact: true }).click()
  const resizedDownload = page.waitForEvent("download")
  await page.getByRole("button", { name: "Download", exact: true }).click()
  const resized = new DataView(
    await Bun.file((await (await resizedDownload).path())!).arrayBuffer(),
  )
  assert.deepEqual([resized.getUint32(16), resized.getUint32(20)], [80, 40])
  await resize.getByText("Size presets", { exact: true }).click()
  await resize.getByRole("button", { name: "512 × 512", exact: true }).click()
  await page.waitForFunction(
    () =>
      document.querySelector<HTMLImageElement>("img.bench-image")
        ?.naturalHeight === 512,
  )
  assert.equal(
    await resize.getByLabel("Width (px)", { exact: true }).inputValue(),
    "512",
  )
  // A document-level drop from a collection page accepts opaque files.
  await page.goto(new URL("/files/", server.url).href)
  // Exercise the interactive app before dispatching a synthetic window event.
  await page.getByRole("button", { name: "Open files", exact: true }).click()
  await uploader.waitFor()
  await page.keyboard.press("Escape")
  await uploader.waitFor({ state: "detached" })
  await page.evaluate(() => {
    const transfer = new DataTransfer()
    transfer.items.add(
      new File([new Uint8Array([15, 32, 75, 200])], "misc.unrecognized"),
    )
    window.dispatchEvent(
      new DragEvent("drop", {
        dataTransfer: transfer,
        bubbles: true,
        cancelable: true,
      }),
    )
  })
  await uploader
    .getByRole("button", { name: "File Inspector", exact: true })
    .click()
  await page.waitForURL("**/tools/file-inspector/")
  await page.getByRole("button", { name: "Run tool" }).click()
  assert.equal(
    JSON.parse(await page.getByTestId("result").innerText()).name,
    "misc.unrecognized",
  )

  await checkBatch(page, server.url, fixture)
  const transparent = await page.evaluate(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 32
    canvas.height = 32
    return canvas.toDataURL().split(",")[1]
  })
  await checkBatchConverter(page, server.url, transparent)
  await checkBatchCompressor(page, server.url, fixture)
  await checkLibrary(browser, server.url)
  await checkNavigation(browser, server.url)
  await checkShortcuts(browser, server.url)
  await checkEffects(browser, server.url)
  await checkPdfRender(browser, server.url)
  await checkPdfExports(browser, server.url)
  await checkFrames(browser, server.url)
  await checkPdfStamp(browser, server.url)
  await checkPdfLayout(browser, server.url)
  await checkDraw(browser, server.url)
  await checkNumberLab(browser, server.url)
  await checkCalendar(browser, server.url)
  await checkClocks(browser, server.url)
  await checkPhoto(browser, server.url)
  await checkTransform(browser, server.url)
  await checkCompose(browser, server.url)
  await checkUrlTools(browser, server.url)
  await checkSqlBuild(browser, server.url)
  await checkGitTools(browser, server.url)
  await checkReferences(browser, server.url)
  await checkCipher(browser, server.url)
  await checkBase64(browser, server.url)
  await checkToken(browser, server.url)
  await checkPrivacy(browser, server.url)
  await checkKeygen(browser, server.url)
  await checkNetwork(browser, server.url)
  await checkEstimates(browser, server.url)
  await checkZones(browser, server.url)
  await checkScience(browser, server.url)
  await checkMock(browser, server.url)
  await checkJsonStudio(browser, server.url)
  await checkDataGrid(browser, server.url)
  await checkDiagnostics(browser, server.url)
  await checkPlayground(browser, server.url)
  await checkRequests(browser, server.url)
  await checkIconKit(browser, server.url)
  await checkImageMeta(browser, server.url)
  await checkRegex(browser, server.url)
  await checkClean(browser, server.url)
  await checkMarkdown(browser, server.url)
  await checkSourceFormat(browser, server.url)
  await checkMeasure(browser, server.url)
  await checkBackgrounds(browser, server.url)
  await checkStyles(browser, server.url)
  await checkCapture(browser, server.url)
  await checkGif(browser, server.url)
  await checkVideoEdit(browser, server.url)
  await checkVideoFrames(browser, server.url)
  await checkAudioAnalysis(browser, server.url)
  await checkAudioEdit(browser, server.url)
  await checkAudioFx(browser, server.url)
  await checkMatte(browser, server.url)
  await checkQr(browser, server.url)
  await checkPdfAudit(browser, server.url)
  await checkComparison(browser, server.url)
  await checkPostCount(browser, server.url)
  await checkJsonTools(browser, server.url)
  await checkSocialArt(browser, server.url)
  await checkBusiness(browser, server.url)
  await checkWorksheets(browser, server.url)
  await checkCodecs(browser, server.url)
  await checkTextStyles(browser, server.url)
  assert.deepEqual(external, [])
  assert.deepEqual(failures, [])
  console.info(
    "Browser smoke checks passed for " +
      routes.length +
      " exported routes and assets",
  )
} finally {
  await close()
  server.stop(true)
}
