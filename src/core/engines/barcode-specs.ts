import { select, numeric, toggle, type Spec } from "../types"
export const bars: Record<string, [string, string, string]> = {
  "Code 128": [
    "CODE128",
    "TOOLKIT-2025",
    "Letters, digits and symbols for shipping labels and inventory.",
  ],
  "EAN-13": [
    "EAN13",
    "400638133393",
    "12 digits for retail products. A check digit is added.",
  ],
  "UPC-A": [
    "UPC",
    "03600029145",
    "11 digits for US and Canadian retail. A check digit is added.",
  ],
  "EAN-8": [
    "EAN8",
    "9638507",
    "7 digits for small packages. A check digit is added.",
  ],
  "Code 39": [
    "CODE39",
    "ABC-1234",
    "A–Z, 0–9, space and the symbols - . $ / + %.",
  ],
}
export const barcodeSpecs: Spec[] = [
  "barcode-generator",
  "ean-barcode",
  "upc-barcode",
].map((id) => {
  const mode =
    id === "ean-barcode"
      ? "EAN-13"
      : id === "upc-barcode"
        ? "UPC-A"
        : "Code 128"
  return {
    id,
    input: "text",
    browser: true,
    accept: ".txt,text/plain",
    example: bars[mode][1],
    fields: [
      select("symbology", "Symbology", Object.keys(bars), mode),
      numeric("width", "Bar width", 1, 6, 1, 3),
      numeric("height", "Height", 40, 240, 1, 110),
      toggle("text", "Show text", true),
      { type: "text", key: "fg", label: "Bars", initial: "#111111" },
      { type: "text", key: "bg", label: "Background", initial: "#FFFFFF" },
      select("format", "Export", ["SVG", "PNG"]),
    ],
  }
})
