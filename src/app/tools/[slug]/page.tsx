import { PhotoPage } from "@/components/photo/page"
import { pageMetadata } from "@/core/site"
import { IconKitPage } from "@/components/icon-kit-page"
import { MetaPage } from "@/components/metadata/page"
import { RequestPage } from "@/components/requests/page"
import { PlaygroundPage } from "@/components/playground/page"
import { DiagnosticsPage } from "@/components/diagnostics/page"
import { GridPage } from "@/components/data/grid-page"
import { JsonStudioPage } from "@/components/data/json-page"
import { MockPage } from "@/components/data/mock-page"
import { SciencePage } from "@/components/calculators/scientific-page"
import { ZonesPage } from "@/components/calculators/zones-page"
import { EstimatePage } from "@/components/calculators/estimate-page"
import { NetworkPage } from "@/components/calculators/network-page"
import { KeygenPage } from "@/components/security/keygen-page"
import { PrivacyPage } from "@/components/security/privacy-page"
import { TokenPage } from "@/components/security/token-page"
import { Base64Page } from "@/components/base64/page"
import { CipherPage } from "@/components/security/cipher-page"
import { ReferenceRoutes } from "@/components/editors/reference-routes"
import { GitToolsPage } from "@/components/git/page"
import { SqlBuildPage } from "@/components/editors/sql-build-page"
import { RegexTesterPage } from "@/components/editors/regex-tester-page"
import { RegexPartsPage } from "@/components/editors/regex-parts-page"
import { CleanerPage } from "@/components/editors/cleaner-page"
import { RepeatsPage } from "@/components/editors/repeats-page"
import { LoremPage } from "@/components/editors/lorem-page"
import { cleanRoutes, extractRoutes } from "@/core/engines/clean-specs"
import { MarkdownAuthor } from "@/components/editors/markdown-author"
import { MarkdownToolsPage } from "@/components/editors/markdown-tools-page"
import { SqlPage, FormatPage } from "@/components/editors/format-page"
import { MeasurePage } from "@/components/design/measure-page"
import { ScalePage } from "@/components/design/scale-page"
import { BackgroundPage } from "@/components/design/background-page"
import { StylePage } from "@/components/design/style-page"
import { CapturePage } from "@/components/capture/page"
import { GifMakerPage } from "@/components/gif/maker-page"
import { GifFramesPage } from "@/components/gif/frames-page"
import { VideoGifPage } from "@/components/gif/video-page"
import { VideoEditorPage } from "@/components/video/editor-page"
import { VideoFramePage } from "@/components/video/frame-page"
import { AudioAnalysisPage } from "@/components/audio/analysis-page"
import { SelectionPage } from "@/components/audio/selection-page"
import { JoinPage } from "@/components/audio/join-page"
import { AudioEffectPage } from "@/components/audio/effect-page"
import { ParserPage } from "@/components/links/parser-page"
import { LinkBuilderPage } from "@/components/links/builder-page"
import { CompositionPage } from "@/components/composition-page"
import { TransformPage } from "@/components/transform-page"
import { ClockPage } from "@/components/calculators/clock-page"
import { CalendarPage } from "@/components/calculators/calendar-page"
import { StatisticsPage } from "@/components/calculators/statistics-page"
import { NumeralsPage } from "@/components/calculators/numerals-page"
import { ArithmeticPage } from "@/components/calculators/arithmetic-page"
import { statIds, numeralIds } from "@/core/engines/number-lab-specs"
import { DrawPage } from "@/components/draw/draw-page"
import { LayoutPage } from "@/components/pdf/layout-page"
import { StampPage } from "@/components/pdf/stamp-page"
import { FramePage } from "@/components/frame-page"
import { MattePage } from "@/components/matte-page"
import { ScanPage } from "@/components/codes/scan-page"
import { QrPage } from "@/components/codes/qr-page"
import { BarcodePage } from "@/components/codes/barcode-page"
import { AuditPage } from "@/components/pdf/audit-data"
import { ComparisonPage } from "@/components/editors/comparison-page"
import { PostCounterPage } from "@/components/social/post-counter-page"
import { JsonTransformPage } from "@/components/editors/json-transform-page"
import { SocialArtPage } from "@/components/social/art-page"
import { BusinessPage } from "@/components/business/document-page"
import { CodecWorkspace } from "@/components/editors/codec-workspace"
import { StyledWorkspace } from "@/components/editors/styled-workspace"
import { WorksheetPage } from "@/components/calculators/worksheet-page"
import { PdfTextPage } from "@/components/pdf/text-page"
import { PdfRasterPage } from "@/components/pdf/raster-page"
import { isRasterPdf } from "@/core/engines/pdf-render-specs"
import { PdfReaderPage } from "@/components/pdf/reader-page"
import { PresentationPage } from "@/components/pdf/presentation-page"
import { BatchWorkspace } from "@/components/batch-workspace"
import { EffectsWorkspace } from "@/components/effects-workspace"
import { liveIds, lookupTool } from "@/core/manifest"
import { byId } from "@/catalog"
import { FolderOverview } from "@/components/files/overview"
import { ArchivePage } from "@/components/files/archive"
import { RenamePage } from "@/components/files/rename"
import { ProtectionPage } from "@/components/pdf/protection-page"
import { OfficePage } from "@/components/pdf/office-page"
import { PrintPage } from "@/components/pdf/print-page"
import { ColorsPage } from "@/components/design/colors-page"
import { ImageColorsPage } from "@/components/design/image-colors"
import { SvgPage } from "@/components/design/svg-page"
import { ImageArtPage } from "@/components/image-art/page"
import { ImageReviewPage } from "@/components/image-art/review"
import { LatexPage } from "@/components/editors/latex-page"
import { PdfReviewPage } from "@/components/pdf/review-page"
import { PdfEditPage } from "@/components/pdf/edit-page"
import { FontPage } from "@/components/design/fonts-page"
import { GradientPage } from "@/components/design/gradient-page"
import { CodeImagePage } from "@/components/design/code-image-page"
import { BoxStylePage } from "@/components/design/box-style-page"
import { Workspace } from "@/components/workspace"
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
  if (group === "privacy") return <PrivacyPage id={slug} key={slug} />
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
