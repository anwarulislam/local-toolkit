export { suggestTools, type Descriptor } from "./handoff"
export { recognizeFiles } from "./recognize"
import { lookupTool, type Group } from "./manifest"
import {
  validate,
  type Engine,
  type Options,
  type RunContext,
  type Result,
} from "./types"
export { describeTool, liveIds, specs } from "./manifest"
export type {
  Field,
  Options,
  Spec,
  Result,
  RunContext,
  BatchItem,
} from "./types"
export async function runTool(
  id: string,
  input: string | Blob | Blob[] = "",
  options: Options = {},
  context: RunContext = {},
): Promise<Result> {
  const { spec, group } = lookupTool(id),
    opts = validate(spec.fields, options)
  if (
    spec.input === "optional-file" &&
    !(input instanceof Blob) &&
    input !== ""
  )
    throw new TypeError("Expected a Blob, File, or empty input")
  if (
    spec.input === "text-or-files" &&
    typeof input !== "string" &&
    !(input instanceof Blob) &&
    !(
      Array.isArray(input) &&
      input.length &&
      input.every((v) => v instanceof Blob)
    )
  )
    throw new TypeError("Expected text, a file, or a nonempty file list.")
  if (
    spec.input === "text-or-file" &&
    typeof input !== "string" &&
    !(input instanceof Blob)
  )
    throw new TypeError("Expected text, a Blob or a File")
  if (spec.input === "text" && typeof input !== "string")
    throw new TypeError("Expected text input")
  if (spec.input === "file" && !(input instanceof Blob))
    throw new TypeError("Expected a Blob or File")
  if (
    spec.input === "files" &&
    (!Array.isArray(input) ||
      !input.length ||
      !input.every((f) => f instanceof Blob))
  )
    throw new TypeError("Expected a nonempty array of files")
  if (typeof input === "string" && input.length > 8_000_000)
    throw new Error("Text exceeds the 8 million character limit")
  return (await engines[group]())(input, opts, id, context)
}
const engines: Record<Group, () => Promise<Engine>> = {
  "sql-build": async () => (await import("./engines/sql-build")).runSqlBuild,
  "git-tools": async () => (await import("./engines/git-tools")).runGitTools,
  reference: async () => (await import("./engines/reference")).runReference,
  cipher: async () => (await import("./engines/cipher")).runCipher,
  base64: async () => (await import("./engines/base64")).runB64,
  token: async () => (await import("./engines/token")).runToken,
  privacy: async () => (await import("./engines/privacy")).runPrivacy,
  keygen: async () => (await import("./engines/keygen")).runKeygen,
  network: async () => (await import("./engines/network")).runNet,
  estimate: async () => (await import("./engines/estimate")).runEstimate,
  "time-zone": async () => (await import("./engines/time-zone")).runZone,
  science: async () => (await import("./engines/science")).runScience,
  mock: async () => (await import("./engines/mock")).runMock,
  "json-studio": async () =>
    (await import("./engines/json-studio")).runJsonStudio,
  "data-grid": async () => (await import("./engines/data-grid")).runGrid,
  diagnostics: async () =>
    (await import("./engines/diagnostics")).runDiagnostic,
  playground: async () => (await import("./engines/playground")).runPlay,
  requests: async () => (await import("./engines/requests")).runRequest,
  folder: async () => (await import("./engines/folder")).runFolder,
  archive: async () => (await import("./engines/archive")).runArchive,
  rename: async () => (await import("./engines/rename")).runRename,
  "pdf-protection": async () =>
    (await import("./engines/pdf-protection")).runProtection,
  office: async () => (await import("./engines/office")).runOffice,
  print: async () => (await import("./engines/print")).runPrint,
  colors: async () => (await import("./engines/colors")).runColors,
  "image-colors": async () =>
    (await import("./engines/image-colors")).runImageColors,
  svg: async () => (await import("./engines/svg")).runSvg,
  "image-art": async () => (await import("./engines/image-art")).runImageArt,
  "image-review": async () =>
    (await import("./engines/image-review")).runImageReview,
  latex: async () => (await import("./engines/latex")).runLatex,
  "pdf-review": async () => (await import("./engines/pdf-review")).runPdfReview,
  "pdf-edit": async () => (await import("./engines/pdf-edit")).runPdfEdit,
  font: async () => (await import("./engines/font")).runFont,
  gradient: async () => (await import("./engines/gradient")).runGradient,
  "code-image": async () => (await import("./engines/code-image")).runCodeImage,
  "box-style": async () => (await import("./engines/box-style")).runBoxStyle,
  photo: async () => (await import("./engines/photo")).runPhoto,
  "icon-kit": async () => (await import("./engines/icon-kit")).runIconKit,
  "image-meta": async () => (await import("./engines/image-meta")).runMeta,
  regex: async () => (await import("./engines/regex")).runRegex,
  clean: async () => (await import("./engines/clean")).runClean,
  markdown: async () => (await import("./engines/markdown")).runMarkdown,
  "source-format": async () =>
    (await import("./engines/source-format")).runSourceFormat,
  measure: async () => (await import("./engines/measure")).runMeasure,
  background: async () => (await import("./engines/background")).runBackground,
  style: async () => (await import("./engines/style")).runStyle,
  capture: async () => (await import("./engines/capture")).runCapture,
  gif: async () => (await import("./engines/gif")).runGif,
  "video-edit": async () => (await import("./engines/video-edit")).runVideoEdit,
  "video-frames": async () =>
    (await import("./engines/video-frames")).runVideoFrames,
  "audio-analysis": async () =>
    (await import("./engines/audio-analysis")).runAudioAnalysis,
  "audio-edit": async () => (await import("./engines/audio-edit")).runAudioEdit,
  "audio-fx": async () => (await import("./engines/audio-fx")).runAudioFx,
  "url-tools": async () => (await import("./engines/url-tools")).runUrlTools,
  compose: async () => (await import("./engines/compose")).runCompose,
  transform: async () => (await import("./engines/transform")).runTransform,
  clocks: async () => (await import("./engines/clocks")).runClocks,
  calendar: async () => (await import("./engines/calendar")).runCalendar,
  "number-lab": async () => (await import("./engines/number-lab")).runNumberLab,
  draw: async () => (await import("./engines/draw")).runDraw,
  "pdf-layout": async () => (await import("./engines/pdf-layout")).runPdfLayout,
  "pdf-stamp": async () => (await import("./engines/pdf-stamp")).runPdfStamp,
  matte: async () => (await import("./engines/matte")).runMatte,
  "qr-scan": async () => (await import("./engines/qr-scan")).runQrScan,
  qr: async () => (await import("./engines/qr")).runQr,
  barcode: async () => (await import("./engines/barcode")).runBarcode,
  "pdf-audit": async () => (await import("./engines/pdf-audit")).runPdfAudit,
  comparison: async () => (await import("./engines/comparison")).runComparison,
  "post-count": async () => (await import("./engines/post-count")).runPostCount,
  "json-tools": async () => (await import("./engines/json-tools")).runJsonTools,
  "social-art": async () => (await import("./engines/social-art")).runSocialArt,
  business: async () => (await import("./engines/business")).runBusiness,
  codecs: async () => (await import("./engines/codecs")).runCodecs,
  styled: async () => (await import("./engines/styled")).runStyled,
  worksheet: async () => (await import("./engines/worksheet")).runWorksheet,
  "pdf-render": async () => (await import("./engines/pdf-render")).runPdfRender,
  "pdf-reader": async () => (await import("./engines/pdf-reader")).runPdfReader,
  effects: async () => (await import("./engines/effects")).runEffects,
  batch: async () => (await import("./engines/batch")).runBatch,
  studio: async () => (await import("./engines/studio")).runStudio,
  random: async () => (await import("./engines/random")).runRandom,
  social: async () => (await import("./engines/social")).runSocial,
  media: async () => (await import("./engines/media")).runMedia,
  calc: async () => (await import("./engines/calc")).runCalc,
  json: async () => (await import("./engines/json")).runJson,
  image: async () => (await import("./engines/image")).runImage,
  csv: async () => (await import("./engines/csv")).runCsv,
  pdf: async () => (await import("./engines/pdf")).runPdf,
  text: async () => (await import("./engines/text")).runText,
  files: async () => (await import("./engines/files")).runFile,
}
