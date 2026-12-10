import { folderSpecs } from "./engines/folder-specs"
import { archiveSpecs } from "./engines/archive-specs"
import { renameSpecs } from "./engines/rename-specs"
import { protectionSpecs } from "./engines/pdf-protection-specs"
import { officeSpecs } from "./engines/office-specs"
import { printSpecs } from "./engines/print-specs"
import { colorSpecs } from "./engines/colors-specs"
import { imageColorSpecs } from "./engines/image-colors-specs"
import { svgSpecs } from "./engines/svg-specs"
import { imageArtSpecs } from "./engines/image-art-specs"
import { imageReviewSpecs } from "./engines/image-review-specs"
import { latexSpecs } from "./engines/latex-specs"
import { pdfReviewSpecs } from "./engines/pdf-review-specs"
import { editSpecs } from "./engines/pdf-edit-specs"
import { fontSpecs } from "./engines/font-specs"
import { gradientSpecs } from "./engines/gradient-specs"
import { codeImageSpecs } from "./engines/code-image-specs"
import { boxStyleSpecs } from "./engines/box-style-specs"
import { photoSpecs } from "./engines/photo-specs"
import { iconSpecs } from "./engines/icon-kit-specs"
import { metaSpecs } from "./engines/image-meta-specs"
import { requestSpecs } from "./engines/requests-specs"
import { playSpecs } from "./engines/playground-specs"
import { diagnosticSpecs } from "./engines/diagnostics-specs"
import { gridSpecs } from "./engines/data-grid-specs"
import { jsonStudioSpecs } from "./engines/json-studio-specs"
import { mockSpecs } from "./engines/mock-specs"
import { scienceSpecs } from "./engines/science-specs"
import { zoneSpecs } from "./engines/time-zone-specs"
import { estimates } from "./engines/estimate-specs"
import { netSpecs } from "./engines/network-specs"
import { keygenSpecs } from "./engines/keygen-specs"
import { privacySpecs } from "./engines/privacy-specs"
import { tokenSpecs } from "./engines/token-specs"
import { b64Specs } from "./engines/base64-specs"
import { cipherSpecs } from "./engines/cipher-specs"
import { referenceSpecs } from "./engines/reference-specs"
import { gitToolSpecs } from "./engines/git-tools-specs"
import { sqlBuildSpecs } from "./engines/sql-build-specs"
import { regexSpecs } from "./engines/regex-specs"
import { cleanSpecs } from "./engines/clean-specs"
import { markdownSpecs } from "./engines/markdown-specs"
import { sourceFormatSpecs } from "./engines/source-format-specs"
import { measureSpecs } from "./engines/measure-specs"
import { backgroundSpecs } from "./engines/background-specs"
import { styleSpecs } from "./engines/style-specs"
import { captureSpecs } from "./engines/capture-specs"
import { gifSpecs } from "./engines/gif-specs"
import { videoEditSpecs } from "./engines/video-edit-specs"
import { videoFrameSpecs } from "./engines/video-frames-specs"
import { audioAnalysisSpecs } from "./engines/audio-analysis-specs"
import { audioEditSpecs } from "./engines/audio-edit-specs"
import { audioFxSpecs } from "./engines/audio-fx-specs"
import { urlToolsSpecs } from "./engines/url-tools-specs"
import { composeSpecs } from "./engines/compose-specs"
import { transformSpecs } from "./engines/transform-specs"
import { clockSpecs } from "./engines/clocks-specs"
import { calendarSpecs } from "./engines/calendar-specs"
import { numberLabSpecs } from "./engines/number-lab-specs"
import { drawSpecs } from "./engines/draw-specs"
import { pdfLayoutSpecs } from "./engines/pdf-layout-specs"
import { pdfStampSpecs } from "./engines/pdf-stamp-specs"
import { matteSpecs } from "./engines/matte-specs"
import { qrScanSpecs } from "./engines/qr-scan-specs"
import { qrSpecs } from "./engines/qr-specs"
import { barcodeSpecs } from "./engines/barcode-specs"
import { pdfAuditSpecs } from "./engines/pdf-audit-specs"
import { comparisonSpecs } from "./engines/comparison-specs"
import { postCountSpecs } from "./engines/post-count-specs"
import { jsonToolsSpecs } from "./engines/json-tools-specs"
import { socialArtSpecs } from "./engines/social-art-specs"
import { businessSpecs } from "./engines/business-specs"
import { batchSpecs } from "./engines/batch-specs"
import { studioSpecs } from "./engines/studio-specs"
import { randomSpecs } from "./engines/random-specs"
import { socialSpecs } from "./engines/social-specs"
import { mediaSpecs } from "./engines/media-specs"
import { calcSpecs } from "./engines/calc-specs"
import { fileSpecs } from "./engines/file-specs"
import { textSpecs } from "./engines/text-specs"
import { pdfSpecs } from "./engines/pdf-specs"
import { csvSpecs } from "./engines/csv-specs"
import { imageSpecs } from "./engines/image-specs"
import { jsonSpecs } from "./engines/json-specs"
import { effectsSpecs } from "./engines/effects-specs"
import { codecsSpecs } from "./engines/codecs-specs"
import { styledSpecs } from "./engines/styled-specs"
import { worksheetSpecs } from "./engines/worksheet-specs"
import { pdfRenderSpecs } from "./engines/pdf-render-specs"
import { pdfReaderSpecs } from "./engines/pdf-reader-specs"
export const groups = {
  folder: folderSpecs,
  archive: archiveSpecs,
  rename: renameSpecs,
  "pdf-protection": protectionSpecs,
  office: officeSpecs,
  print: printSpecs,
  colors: colorSpecs,
  "image-colors": imageColorSpecs,
  svg: svgSpecs,
  "image-art": imageArtSpecs,
  "image-review": imageReviewSpecs,
  latex: latexSpecs,
  "pdf-review": pdfReviewSpecs,
  "pdf-edit": editSpecs,
  font: fontSpecs,
  gradient: gradientSpecs,
  "code-image": codeImageSpecs,
  "box-style": boxStyleSpecs,
  photo: photoSpecs,
  "icon-kit": iconSpecs,
  "image-meta": metaSpecs,
  requests: requestSpecs,
  playground: playSpecs,
  diagnostics: diagnosticSpecs,
  "data-grid": gridSpecs,
  "json-studio": jsonStudioSpecs,
  mock: mockSpecs,
  science: scienceSpecs,
  "time-zone": zoneSpecs,
  estimate: estimates,
  network: netSpecs,
  keygen: keygenSpecs,
  privacy: privacySpecs,
  token: tokenSpecs,
  base64: b64Specs,
  cipher: cipherSpecs,
  reference: referenceSpecs,
  "git-tools": gitToolSpecs,
  "sql-build": sqlBuildSpecs,
  regex: regexSpecs,
  clean: cleanSpecs,
  markdown: markdownSpecs,
  "source-format": sourceFormatSpecs,
  measure: measureSpecs,
  background: backgroundSpecs,
  style: styleSpecs,
  capture: captureSpecs,
  gif: gifSpecs,
  "video-edit": videoEditSpecs,
  "video-frames": videoFrameSpecs,
  "audio-analysis": audioAnalysisSpecs,
  "audio-edit": audioEditSpecs,
  "audio-fx": audioFxSpecs,
  "url-tools": urlToolsSpecs,
  compose: composeSpecs,
  transform: transformSpecs,
  clocks: clockSpecs,
  calendar: calendarSpecs,
  "number-lab": numberLabSpecs,
  draw: drawSpecs,
  "pdf-layout": pdfLayoutSpecs,
  "pdf-stamp": pdfStampSpecs,
  matte: matteSpecs,
  "qr-scan": qrScanSpecs,
  qr: qrSpecs,
  barcode: barcodeSpecs,
  "pdf-audit": pdfAuditSpecs,
  comparison: comparisonSpecs,
  "post-count": postCountSpecs,
  "json-tools": jsonToolsSpecs,
  "social-art": socialArtSpecs,
  business: businessSpecs,
  "pdf-reader": pdfReaderSpecs,
  "pdf-render": pdfRenderSpecs,
  worksheet: worksheetSpecs,
  styled: styledSpecs,
  codecs: codecsSpecs,
  effects: effectsSpecs,
  batch: batchSpecs,
  studio: studioSpecs,
  random: randomSpecs,
  social: socialSpecs,
  media: mediaSpecs,
  calc: calcSpecs,
  json: jsonSpecs,
  image: imageSpecs,
  csv: csvSpecs,
  pdf: pdfSpecs,
  text: textSpecs,
  files: fileSpecs,
}
export type Group = keyof typeof groups
const entries = Object.entries(groups).flatMap(([group, items]) =>
  items.map((spec) => ({ spec, group: group as Group })),
)
const index = new Map(entries.map((e) => [e.spec.id, e]))
if (entries.length !== index.size) throw new Error("Duplicate tool IDs")
export const specs = entries.map((e) => e.spec)
export const liveIds: readonly string[] = specs.map((s) => s.id)
export function lookupTool(id: string) {
  const e = index.get(id)
  if (!e) throw new Error("Unknown or unavailable tool: " + id)
  return e
}
export function describeTool(id: string) {
  return lookupTool(id).spec
}
