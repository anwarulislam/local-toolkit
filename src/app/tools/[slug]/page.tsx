import {
  PhotoPage,
  IconKitPage,
  MetaPage,
  RequestPage,
  PlaygroundPage,
  DiagnosticsPage,
  GridPage,
  JsonStudioPage,
  MockPage,
  SciencePage,
  ZonesPage,
  EstimatePage,
  NetworkPage,
  KeygenPage,
  PrivacyPage,
  TokenPage,
  Base64Page,
  CipherPage,
  ReferenceRoutes,
  GitToolsPage,
  SqlBuildPage,
  RegexTesterPage,
  RegexPartsPage,
  CleanerPage,
  RepeatsPage,
  LoremPage,
  MarkdownAuthor,
  MarkdownToolsPage,
  SqlPage,
  FormatPage,
  MeasurePage,
  ScalePage,
  BackgroundPage,
  StylePage,
  CapturePage,
  GifMakerPage,
  GifFramesPage,
  VideoGifPage,
  VideoEditorPage,
  VideoFramePage,
  AudioAnalysisPage,
  SelectionPage,
  JoinPage,
  AudioEffectPage,
  ParserPage,
  LinkBuilderPage,
  CompositionPage,
  TransformPage,
  ClockPage,
  CalendarPage,
  StatisticsPage,
  NumeralsPage,
  ArithmeticPage,
  DrawPage,
  LayoutPage,
  StampPage,
  FramePage,
  MattePage,
  ScanPage,
  QrPage,
  BarcodePage,
  AuditPage,
  ComparisonPage,
  PostCounterPage,
  JsonTransformPage,
  SocialArtPage,
  BusinessPage,
  CodecWorkspace,
  StyledWorkspace,
  WorksheetPage,
  PdfTextPage,
  PdfRasterPage,
  PdfReaderPage,
  PresentationPage,
  BatchWorkspace,
  EffectsWorkspace,
  FolderOverview,
  ArchivePage,
  RenamePage,
  ProtectionPage,
  OfficePage,
  PrintPage,
  ColorsPage,
  ImageColorsPage,
  SvgPage,
  ImageArtPage,
  ImageReviewPage,
  LatexPage,
  PdfReviewPage,
  PdfEditPage,
  FontPage,
  GradientPage,
  CodeImagePage,
  BoxStylePage,
  Workspace,
} from "@/components/tool-workspaces"
import { pageMetadata } from "@/core/site"
import { cleanRoutes, extractRoutes } from "@/core/engines/clean-specs"
import { statIds, numeralIds } from "@/core/engines/number-lab-specs"
import { isRasterPdf } from "@/core/engines/pdf-render-specs"
import { liveIds, lookupTool } from "@/core/manifest"
import { byId } from "@/catalog"
import { notFound } from "next/navigation"
export const dynamicParams = false
export const generateStaticParams = () => liveIds.map((slug) => ({ slug }))
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const t = byId.get((await params).slug)
  if (!t || !liveIds.includes(t.id)) notFound()
  return pageMetadata("/tools/" + t.id + "/")
}
export default async function Tool({ params }: Props) {
  const { slug } = await params,
    t = byId.get(slug)
  if (!t || !liveIds.includes(slug)) notFound()
  const { group } = lookupTool(slug)
  if (group === "folder") return <FolderOverview key={slug} id={slug} />
  if (group === "archive") return <ArchivePage key={slug} id={slug} />
  if (group === "rename") return <RenamePage key={slug} id={slug} />
  if (group === "pdf-protection") return <ProtectionPage key={slug} id={slug} />
  if (group === "office") return <OfficePage key={slug} id={slug} />
  if (group === "print") return <PrintPage key={slug} id={slug} />
  if (group === "colors") return <ColorsPage key={slug} id={slug} />
  if (group === "image-colors") return <ImageColorsPage key={slug} id={slug} />
  if (group === "svg") return <SvgPage key={slug} id={slug} />
  if (group === "image-art") return <ImageArtPage key={slug} id={slug} />
  if (group === "image-review") return <ImageReviewPage key={slug} id={slug} />
  if (group === "latex") return <LatexPage key={slug} id={slug} />
  if (group === "pdf-review") return <PdfReviewPage key={slug} id={slug} />
  if (group === "pdf-edit") return <PdfEditPage key={slug} id={slug} />
  if (group === "font") return <FontPage key={slug} id={slug} />
  if (group === "gradient") return <GradientPage key={slug} id={slug} />
  if (group === "code-image") return <CodeImagePage key={slug} id={slug} />
  if (group === "box-style") return <BoxStylePage key={slug} id={slug} />
  if (group === "sql-build") return <SqlBuildPage id={slug} key={slug} />
  if (group === "git-tools") return <GitToolsPage id={slug} key={slug} />
  if (group === "reference") return <ReferenceRoutes id={slug} key={slug} />
  if (group === "cipher") return <CipherPage id={slug} key={slug} />
  if (group === "base64") return <Base64Page id={slug} key={slug} />
  if (group === "token") return <TokenPage id={slug} key={slug} />
  if (
    group === "privacy" ||
    (group === "random" &&
      slug !== "uuid-generator" &&
      slug !== "nanoid-generator")
  )
    return <PrivacyPage id={slug} key={slug} />
  if (group === "keygen") return <KeygenPage id={slug} key={slug} />
  if (group === "network") return <NetworkPage id={slug} key={slug} />
  if (group === "estimate") return <EstimatePage id={slug} key={slug} />
  if (group === "time-zone") return <ZonesPage id={slug} key={slug} />
  if (group === "science") return <SciencePage id={slug} key={slug} />
  if (group === "mock") return <MockPage id={slug} key={slug} />
  if (group === "json-studio") return <JsonStudioPage id={slug} key={slug} />
  if (group === "data-grid") return <GridPage id={slug} key={slug} />
  if (group === "diagnostics") return <DiagnosticsPage id={slug} key={slug} />
  if (group === "playground") return <PlaygroundPage id={slug} key={slug} />
  if (group === "requests") return <RequestPage id={slug} key={slug} />
  if (group === "photo" || slug === "image-rotate" || slug === "image-flip")
    return <PhotoPage key={slug} id={slug} />
  if (group === "icon-kit") return <IconKitPage key={slug} id={slug} />
  if (group === "image-meta") return <MetaPage id={slug} key={slug} />
  if (group === "regex")
    return ["regex-splitter", "regex-match-extractor"].includes(slug) ? (
      <RegexPartsPage id={slug} key={slug} />
    ) : (
      <RegexTesterPage id={slug} key={slug} />
    )
  if (slug === "lorem-ipsum") return <LoremPage />
  if (["repeated-phrase-finder", "duplicate-word-finder"].includes(slug))
    return <RepeatsPage key={slug} id={slug} />
  if (Object.hasOwn(cleanRoutes, slug) || extractRoutes.includes(slug))
    return <CleanerPage key={slug} id={slug} />
  if (group === "markdown")
    return ["markdown-preview", "markdown-editor"].includes(slug) ? (
      <MarkdownAuthor key={slug} id={slug} />
    ) : (
      <MarkdownToolsPage key={slug} id={slug} />
    )
  if (group === "source-format")
    return slug.startsWith("sql-") ? (
      <SqlPage key={slug} id={slug} />
    ) : (
      <FormatPage key={slug} id={slug} />
    )
  if (group === "measure")
    return ["type-scale", "spacing-calculator"].includes(slug) ? (
      <ScalePage key={slug} id={slug} />
    ) : (
      <MeasurePage key={slug} id={slug} />
    )
  if (group === "background") return <BackgroundPage key={slug} id={slug} />
  if (group === "style") return <StylePage key={slug} id={slug} />
  if (group === "capture") return <CapturePage key={slug} id={slug} />
  if (group === "gif")
    return slug === "gif-frames" ? (
      <GifFramesPage />
    ) : slug === "video-to-gif" ? (
      <VideoGifPage />
    ) : (
      <GifMakerPage key={slug} id={slug} />
    )
  if (group === "video-edit") return <VideoEditorPage key={slug} id={slug} />
  if (group === "video-frames") return <VideoFramePage key={slug} id={slug} />
  if (group === "audio-analysis")
    return <AudioAnalysisPage key={slug} id={slug} />
  if (group === "audio-edit")
    return slug === "audio-joiner" ? (
      <JoinPage />
    ) : (
      <SelectionPage key={slug} id={slug} />
    )
  if (group === "audio-fx") return <AudioEffectPage key={slug} id={slug} />
  if (group === "url-tools")
    return ["utm-builder", "query-string-builder"].includes(slug) ? (
      <LinkBuilderPage key={slug} id={slug} />
    ) : (
      <ParserPage key={slug} id={slug} />
    )
  if (group === "compose") return <CompositionPage key={slug} id={slug} />
  if (group === "transform") return <TransformPage key={slug} id={slug} />
  if (group === "clocks") return <ClockPage key={slug} id={slug} />
  if (group === "calendar") return <CalendarPage key={slug} id={slug} />
  if (group === "number-lab")
    return statIds.includes(slug) ? (
      <StatisticsPage key={slug} id={slug} />
    ) : numeralIds.includes(slug) ? (
      <NumeralsPage key={slug} id={slug} />
    ) : (
      <ArithmeticPage key={slug} id={slug} />
    )
  if (group === "draw") return <DrawPage key={slug} id={slug} />
  if (group === "pdf-layout") return <LayoutPage key={slug} id={slug} />
  if (group === "pdf-stamp") return <StampPage key={slug} id={slug} />
  if (group === "studio") return <FramePage key={slug} id={slug} />
  if (group === "matte") return <MattePage key={slug} id={slug} />
  if (group === "qr-scan") return <ScanPage />
  if (group === "qr") return <QrPage key={slug} id={slug} />
  if (group === "barcode") return <BarcodePage key={slug} id={slug} />
  if (group === "pdf-audit") return <AuditPage key={slug} id={slug} />
  if (group === "comparison") return <ComparisonPage key={slug} id={slug} />
  if (group === "post-count") return <PostCounterPage />
  if (
    group === "json-tools" ||
    slug === "json-minifier" ||
    slug === "json-sort-keys"
  )
    return <JsonTransformPage key={slug} id={slug} />
  if (group === "social-art") return <SocialArtPage key={slug} id={slug} />
  if (group === "business") return <BusinessPage key={slug} id={slug} />
  if (group === "codecs") return <CodecWorkspace key={slug} id={slug} />
  if (group === "styled") return <StyledWorkspace key={slug} id={slug} />
  if (group === "worksheet") return <WorksheetPage key={slug} id={slug} />
  if (group === "pdf-render")
    return isRasterPdf(slug) ? (
      <PdfRasterPage key={slug} id={slug} />
    ) : (
      <PdfTextPage key={slug} id={slug} />
    )
  if (group === "pdf-reader")
    return slug === "pdf-presentation" ? (
      <PresentationPage key={slug} id={slug} />
    ) : (
      <PdfReaderPage key={slug} id={slug} />
    )
  if (group === "batch") return <BatchWorkspace key={slug} id={slug} />
  if (group === "effects") return <EffectsWorkspace key={slug} id={slug} />
  return <Workspace key={slug} id={slug} />
}
