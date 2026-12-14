"use client"
import dynamic from "next/dynamic"

// Keep each workspace prerendered while only loading its UI on matching routes.
export const PhotoPage = dynamic(() =>
  import("@/components/photo/page").then((m) => m.PhotoPage),
)
export const IconKitPage = dynamic(() =>
  import("@/components/icon-kit-page").then((m) => m.IconKitPage),
)
export const MetaPage = dynamic(() =>
  import("@/components/metadata/page").then((m) => m.MetaPage),
)
export const RequestPage = dynamic(() =>
  import("@/components/requests/page").then((m) => m.RequestPage),
)
export const PlaygroundPage = dynamic(() =>
  import("@/components/playground/page").then((m) => m.PlaygroundPage),
)
export const DiagnosticsPage = dynamic(() =>
  import("@/components/diagnostics/page").then((m) => m.DiagnosticsPage),
)
export const GridPage = dynamic(() =>
  import("@/components/data/grid-page").then((m) => m.GridPage),
)
export const JsonStudioPage = dynamic(() =>
  import("@/components/data/json-page").then((m) => m.JsonStudioPage),
)
export const MockPage = dynamic(() =>
  import("@/components/data/mock-page").then((m) => m.MockPage),
)
export const SciencePage = dynamic(() =>
  import("@/components/calculators/scientific-page").then((m) => m.SciencePage),
)
export const ZonesPage = dynamic(() =>
  import("@/components/calculators/zones-page").then((m) => m.ZonesPage),
)
export const EstimatePage = dynamic(() =>
  import("@/components/calculators/estimate-page").then((m) => m.EstimatePage),
)
export const NetworkPage = dynamic(() =>
  import("@/components/calculators/network-page").then((m) => m.NetworkPage),
)
export const KeygenPage = dynamic(() =>
  import("@/components/security/keygen-page").then((m) => m.KeygenPage),
)
export const PrivacyPage = dynamic(() =>
  import("@/components/security/privacy-page").then((m) => m.PrivacyPage),
)
export const TokenPage = dynamic(() =>
  import("@/components/security/token-page").then((m) => m.TokenPage),
)
export const Base64Page = dynamic(() =>
  import("@/components/base64/page").then((m) => m.Base64Page),
)
export const CipherPage = dynamic(() =>
  import("@/components/security/cipher-page").then((m) => m.CipherPage),
)
export const ReferenceRoutes = dynamic(() =>
  import("@/components/editors/reference-routes").then(
    (m) => m.ReferenceRoutes,
  ),
)
export const GitToolsPage = dynamic(() =>
  import("@/components/git/page").then((m) => m.GitToolsPage),
)
export const SqlBuildPage = dynamic(() =>
  import("@/components/editors/sql-build-page").then((m) => m.SqlBuildPage),
)
export const RegexTesterPage = dynamic(() =>
  import("@/components/editors/regex-tester-page").then(
    (m) => m.RegexTesterPage,
  ),
)
export const RegexPartsPage = dynamic(() =>
  import("@/components/editors/regex-parts-page").then((m) => m.RegexPartsPage),
)
export const CleanerPage = dynamic(() =>
  import("@/components/editors/cleaner-page").then((m) => m.CleanerPage),
)
export const RepeatsPage = dynamic(() =>
  import("@/components/editors/repeats-page").then((m) => m.RepeatsPage),
)
export const LoremPage = dynamic(() =>
  import("@/components/editors/lorem-page").then((m) => m.LoremPage),
)
export const MarkdownAuthor = dynamic(() =>
  import("@/components/editors/markdown-author").then((m) => m.MarkdownAuthor),
)
export const MarkdownToolsPage = dynamic(() =>
  import("@/components/editors/markdown-tools-page").then(
    (m) => m.MarkdownToolsPage,
  ),
)
export const SqlPage = dynamic(() =>
  import("@/components/editors/format-page").then((m) => m.SqlPage),
)
export const FormatPage = dynamic(() =>
  import("@/components/editors/format-page").then((m) => m.FormatPage),
)
export const MeasurePage = dynamic(() =>
  import("@/components/design/measure-page").then((m) => m.MeasurePage),
)
export const ScalePage = dynamic(() =>
  import("@/components/design/scale-page").then((m) => m.ScalePage),
)
export const BackgroundPage = dynamic(() =>
  import("@/components/design/background-page").then((m) => m.BackgroundPage),
)
export const StylePage = dynamic(() =>
  import("@/components/design/style-page").then((m) => m.StylePage),
)
export const CapturePage = dynamic(() =>
  import("@/components/capture/page").then((m) => m.CapturePage),
)
export const GifMakerPage = dynamic(() =>
  import("@/components/gif/maker-page").then((m) => m.GifMakerPage),
)
export const GifFramesPage = dynamic(() =>
  import("@/components/gif/frames-page").then((m) => m.GifFramesPage),
)
export const VideoGifPage = dynamic(() =>
  import("@/components/gif/video-page").then((m) => m.VideoGifPage),
)
export const VideoEditorPage = dynamic(() =>
  import("@/components/video/editor-page").then((m) => m.VideoEditorPage),
)
export const VideoFramePage = dynamic(() =>
  import("@/components/video/frame-page").then((m) => m.VideoFramePage),
)
export const AudioAnalysisPage = dynamic(() =>
  import("@/components/audio/analysis-page").then((m) => m.AudioAnalysisPage),
)
export const SelectionPage = dynamic(() =>
  import("@/components/audio/selection-page").then((m) => m.SelectionPage),
)
export const JoinPage = dynamic(() =>
  import("@/components/audio/join-page").then((m) => m.JoinPage),
)
export const AudioEffectPage = dynamic(() =>
  import("@/components/audio/effect-page").then((m) => m.AudioEffectPage),
)
export const ParserPage = dynamic(() =>
  import("@/components/links/parser-page").then((m) => m.ParserPage),
)
export const LinkBuilderPage = dynamic(() =>
  import("@/components/links/builder-page").then((m) => m.LinkBuilderPage),
)
export const CompositionPage = dynamic(() =>
  import("@/components/composition-page").then((m) => m.CompositionPage),
)
export const TransformPage = dynamic(() =>
  import("@/components/transform-page").then((m) => m.TransformPage),
)
export const ClockPage = dynamic(() =>
  import("@/components/calculators/clock-page").then((m) => m.ClockPage),
)
export const CalendarPage = dynamic(() =>
  import("@/components/calculators/calendar-page").then((m) => m.CalendarPage),
)
export const StatisticsPage = dynamic(() =>
  import("@/components/calculators/statistics-page").then(
    (m) => m.StatisticsPage,
  ),
)
export const NumeralsPage = dynamic(() =>
  import("@/components/calculators/numerals-page").then((m) => m.NumeralsPage),
)
export const ArithmeticPage = dynamic(() =>
  import("@/components/calculators/arithmetic-page").then(
    (m) => m.ArithmeticPage,
  ),
)
export const DrawPage = dynamic(() =>
  import("@/components/draw/draw-page").then((m) => m.DrawPage),
)
export const LayoutPage = dynamic(() =>
  import("@/components/pdf/layout-page").then((m) => m.LayoutPage),
)
export const StampPage = dynamic(() =>
  import("@/components/pdf/stamp-page").then((m) => m.StampPage),
)
export const FramePage = dynamic(() =>
  import("@/components/frame-page").then((m) => m.FramePage),
)
export const MattePage = dynamic(() =>
  import("@/components/matte-page").then((m) => m.MattePage),
)
export const ScanPage = dynamic(() =>
  import("@/components/codes/scan-page").then((m) => m.ScanPage),
)
export const QrPage = dynamic(() =>
  import("@/components/codes/qr-page").then((m) => m.QrPage),
)
export const BarcodePage = dynamic(() =>
  import("@/components/codes/barcode-page").then((m) => m.BarcodePage),
)
export const AuditPage = dynamic(() =>
  import("@/components/pdf/audit-data").then((m) => m.AuditPage),
)
export const ComparisonPage = dynamic(() =>
  import("@/components/editors/comparison-page").then((m) => m.ComparisonPage),
)
export const PostCounterPage = dynamic(() =>
  import("@/components/social/post-counter-page").then(
    (m) => m.PostCounterPage,
  ),
)
export const JsonTransformPage = dynamic(() =>
  import("@/components/editors/json-transform-page").then(
    (m) => m.JsonTransformPage,
  ),
)
export const SocialArtPage = dynamic(() =>
  import("@/components/social/art-page").then((m) => m.SocialArtPage),
)
export const BusinessPage = dynamic(() =>
  import("@/components/business/document-page").then((m) => m.BusinessPage),
)
export const CodecWorkspace = dynamic(() =>
  import("@/components/editors/codec-workspace").then((m) => m.CodecWorkspace),
)
export const StyledWorkspace = dynamic(() =>
  import("@/components/editors/styled-workspace").then(
    (m) => m.StyledWorkspace,
  ),
)
export const WorksheetPage = dynamic(() =>
  import("@/components/calculators/worksheet-page").then(
    (m) => m.WorksheetPage,
  ),
)
export const PdfTextPage = dynamic(() =>
  import("@/components/pdf/text-page").then((m) => m.PdfTextPage),
)
export const PdfRasterPage = dynamic(() =>
  import("@/components/pdf/raster-page").then((m) => m.PdfRasterPage),
)
export const PdfReaderPage = dynamic(() =>
  import("@/components/pdf/reader-page").then((m) => m.PdfReaderPage),
)
export const PresentationPage = dynamic(() =>
  import("@/components/pdf/presentation-page").then((m) => m.PresentationPage),
)
export const BatchWorkspace = dynamic(() =>
  import("@/components/batch-workspace").then((m) => m.BatchWorkspace),
)
export const EffectsWorkspace = dynamic(() =>
  import("@/components/effects-workspace").then((m) => m.EffectsWorkspace),
)
export const FolderOverview = dynamic(() =>
  import("@/components/files/overview").then((m) => m.FolderOverview),
)
export const ArchivePage = dynamic(() =>
  import("@/components/files/archive").then((m) => m.ArchivePage),
)
export const RenamePage = dynamic(() =>
  import("@/components/files/rename").then((m) => m.RenamePage),
)
export const ProtectionPage = dynamic(() =>
  import("@/components/pdf/protection-page").then((m) => m.ProtectionPage),
)
export const OfficePage = dynamic(() =>
  import("@/components/pdf/office-page").then((m) => m.OfficePage),
)
export const PrintPage = dynamic(() =>
  import("@/components/pdf/print-page").then((m) => m.PrintPage),
)
export const ColorsPage = dynamic(() =>
  import("@/components/design/colors-page").then((m) => m.ColorsPage),
)
export const ImageColorsPage = dynamic(() =>
  import("@/components/design/image-colors").then((m) => m.ImageColorsPage),
)
export const SvgPage = dynamic(() =>
  import("@/components/design/svg-page").then((m) => m.SvgPage),
)
export const ImageArtPage = dynamic(() =>
  import("@/components/image-art/page").then((m) => m.ImageArtPage),
)
export const ImageReviewPage = dynamic(() =>
  import("@/components/image-art/review").then((m) => m.ImageReviewPage),
)
export const LatexPage = dynamic(() =>
  import("@/components/editors/latex-page").then((m) => m.LatexPage),
)
export const PdfReviewPage = dynamic(() =>
  import("@/components/pdf/review-page").then((m) => m.PdfReviewPage),
)
export const PdfEditPage = dynamic(() =>
  import("@/components/pdf/edit-page").then((m) => m.PdfEditPage),
)
export const FontPage = dynamic(() =>
  import("@/components/design/fonts-page").then((m) => m.FontPage),
)
export const GradientPage = dynamic(() =>
  import("@/components/design/gradient-page").then((m) => m.GradientPage),
)
export const CodeImagePage = dynamic(() =>
  import("@/components/design/code-image-page").then((m) => m.CodeImagePage),
)
export const BoxStylePage = dynamic(() =>
  import("@/components/design/box-style-page").then((m) => m.BoxStylePage),
)
export const Workspace = dynamic(() =>
  import("@/components/workspace").then((m) => m.Workspace),
)
