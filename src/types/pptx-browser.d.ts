declare module "pptx-browser" {
  export default class PptxRenderer {
    slideSize: { cx: number; cy: number }
    slideCount: number
    load(source: Blob): Promise<void>
    toSvg(index: number): Promise<string>
    destroy(): void
  }
}
declare module "exceljs/dist/exceljs.min.js" {
  export { default } from "exceljs"
}
