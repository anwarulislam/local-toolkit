import {
  PanelsTopLeft,
  Minimize2,
  Scaling,
  Crop,
  RotateCw,
  FlipHorizontal2,
  Merge,
  Split,
  Copy,
  Eraser,
  Shuffle,
  KeyRound,
  Fingerprint,
  LockKeyhole,
  Braces,
  Binary,
  ArrowRightLeft,
  Clock3,
  CalendarDays,
  Palette,
  ScanSearch,
  WholeWord,
  ListOrdered,
  Hash,
  WandSparkles,
  ChartColumn,
  Captions,
  Link2,
  AudioLines,
  Film,
  Table2,
  ScanLine,
  Image,
  FileText,
  Database,
  Code,
  Type,
  Briefcase,
  Folder,
  Calculator,
  MessageCircle,
  Shield,
  Music,
} from "lucide-react"
import { byId } from "@/catalog"
import { collectionGlyphs, toolAppearance } from "@/catalog/appearance"
const glyphs = {
  PanelsTopLeft,
  Minimize2,
  Scaling,
  Crop,
  RotateCw,
  FlipHorizontal2,
  Merge,
  Split,
  Copy,
  Eraser,
  Shuffle,
  KeyRound,
  Fingerprint,
  LockKeyhole,
  Braces,
  Binary,
  ArrowRightLeft,
  Clock3,
  CalendarDays,
  Palette,
  ScanSearch,
  WholeWord,
  ListOrdered,
  Hash,
  WandSparkles,
  ChartColumn,
  Captions,
  Link2,
  AudioLines,
  Film,
  Table2,
  ScanLine,
  Image,
  FileText,
  Database,
  Code,
  Type,
  Briefcase,
  Folder,
  Calculator,
  MessageCircle,
  Shield,
  Music,
}
export function ToolIcon({ id }: { id: string }) {
  const t = byId.get(id),
    { glyph, color } = toolAppearance(id, t?.owner ?? "files"),
    Icon = glyphs[glyph]
  return (
    <span
      aria-hidden="true"
      data-tool-icon={id}
      data-category={color}
      className="tool-glyph"
    >
      <Icon />
    </span>
  )
}
export function CategoryIcon({ id }: { id: string }) {
  const Icon =
    glyphs[collectionGlyphs[id as keyof typeof collectionGlyphs] ?? "Folder"]
  return (
    <span aria-hidden="true" data-category={id} className="tool-glyph">
      <Icon />
    </span>
  )
}
