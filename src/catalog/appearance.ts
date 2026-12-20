// Operation-specific glyphs take priority over a tool's collection glyph.
const operations = [
  ["PanelsTopLeft", /screenshot|mockup|frame/],
  ["Minimize2", /compress|optimi|minif/],
  ["Scaling", /resize|scale|dimension/],
  ["Crop", /crop|trim/],
  ["RotateCw", /rotate|rotation/],
  ["FlipHorizontal2", /flip|mirror|reverse/],
  ["Merge", /merge|join|combine|concaten/],
  ["Split", /split|extract|separate/],
  ["Copy", /duplicate|copy|clone/],
  ["Eraser", /remov|clean|eras|delete|strip/],
  ["Shuffle", /random|shuffle/],
  ["KeyRound", /password|secret|token|key-|passphrase/],
  ["Fingerprint", /hash|fingerprint|checksum/],
  ["LockKeyhole", /encrypt|protect|lock|privacy/],
  ["Braces", /json|format|prett/],
  ["Binary", /base64|binary|encod|decod|hex-/],
  ["ArrowRightLeft", /convert|-to-|exchange/],
  ["Clock3", /time|duration|tempo|clock/],
  ["CalendarDays", /date|calendar|age-/],
  ["Palette", /color|palette|gradient/],
  ["ScanSearch", /inspect|detect|analy|metadata|viewer|exif/],
  ["WholeWord", /word|sentence|case|character/],
  ["ListOrdered", /sort|order|list|numbering/],
  ["Hash", /count|hashtag|uuid|nano-id/],
  ["WandSparkles", /generat|maker|creator/],
  ["ChartColumn", /chart|plot|graph|margin|profit/],
  ["Captions", /caption|subtitle/],
  ["Link2", /link|url/],
  ["AudioLines", /audio|tone|sound|noise|voice|^(wav|mp3|flac|m4a|ogg)-to-/],
  ["Film", /video|movie/],
  ["Table2", /csv|row|column|sheet/],
  ["ScanLine", /scan|ocr|qr-|barcode/],
  ["Image", /photo|image/],
  ["FileText", /pdf|document/],
] as const
export const collectionGlyphs = {
  images: "Image",
  pdf: "FileText",
  data: "Database",
  developer: "Code",
  text: "Type",
  design: "Palette",
  career: "Briefcase",
  files: "Folder",
  utilities: "Calculator",
  business: "ChartColumn",
  social: "MessageCircle",
  security: "Shield",
  media: "Music",
} as const
export type Glyph =
  | (typeof operations)[number][0]
  | (typeof collectionGlyphs)[keyof typeof collectionGlyphs]
export function toolAppearance(
  id: string,
  owner: string,
): { glyph: Glyph; color: string } {
  return {
    glyph:
      operations.find(([, pattern]) => pattern.test(id))?.[0] ??
      collectionGlyphs[owner as keyof typeof collectionGlyphs] ??
      "Folder",
    color: owner,
  }
}
