import { select, toggle, type Spec } from "../types"
export const officeSpecs: Spec[] = ["docx", "pptx", "xlsx"].map((ext) => ({
  id: ext + "-to-pdf",
  input: "file",
  browser: true,
  accept: "." + ext + (ext === "xlsx" ? ",.csv" : ""),
  fields:
    ext === "xlsx"
      ? [
          {
            key: "sheets",
            type: "text",
            label: "Sheets (names separated by commas, blank for all)",
            initial: "",
          },
          select("paper", "Paper", ["Letter", "A4"]),
          select("orientation", "Orientation", ["Portrait", "Landscape"]),
          toggle("fit", "Fit to page width", true),
        ]
      : [],
}))
