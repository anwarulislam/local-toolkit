import { numeric, select, type Field, type Spec } from "../types"
export const positions = [
  "top left",
  "top center",
  "top right",
  "bottom left",
  "bottom center",
  "bottom right",
]
export const numberStyles = [
  "{n}",
  "Page {n}",
  "Page {n} of {total}",
  "{n} / {total}",
  "— {n} —",
]
export const waterStyles = [
  "CONFIDENTIAL",
  "DRAFT",
  "COPY",
  "SAMPLE",
  "DO NOT COPY",
  "APPROVED",
]
const str = (key: string, label: string, initial = ""): Field => ({
  key,
  label,
  type: "text",
  initial,
})
export const stampIds = [
  "pdf-header-footer",
  "pdf-add-date",
  "pdf-bates",
  "pdf-page-numbers",
  "pdf-watermark",
]
export const pdfStampSpecs: Spec[] = stampIds.map((id) => {
  const water = id === "pdf-watermark",
    num = id === "pdf-page-numbers",
    bates = id === "pdf-bates",
    date = id === "pdf-add-date"
  return {
    id,
    input: "file",
    accept: ".pdf,application/pdf",
    fields: [
      str("pages", "Pages", "all"),
      str("color", "Color", water ? "#d03030" : "#333333"),
      numeric(
        "size",
        num ? "Font size" : water ? "Size" : "Text size",
        water ? 12 : 6,
        water ? 160 : num ? 36 : 24,
        1,
        water ? 64 : num ? 10 : 9,
      ),
      ...(water
        ? [
            str("text", "Text", waterStyles[0]),
            numeric("opacity", "Opacity", 5, 100, 1, 18),
            numeric("angle", "Angle", -90, 90, 1, -35),
          ]
        : [
            numeric(
              "start",
              num ? "Start at" : "Start numbering at",
              0,
              9999999,
              1,
              1,
            ),
            numeric("margin", "Margin", 8, num ? 96 : 72, 1, 28),
            ...(num
              ? [
                  str("format", "Format", numberStyles[2]),
                  select("position", "Position", positions, positions[4]),
                ]
              : [
                  ...positions.map((p, i) =>
                    str(
                      "slot" + i,
                      p,
                      (bates
                        ? ["", "", "", "", "", "{bates}"]
                        : date
                          ? ["", "", "{date} {time}", "", "", ""]
                          : [
                              "{file}",
                              "",
                              "{date}",
                              "",
                              "Page {page} of {pages}",
                              "",
                            ])[i],
                    ),
                  ),
                  str("date", "Date"),
                  select(
                    "font",
                    "Font",
                    ["Sans", "Serif", "Mono"],
                    bates ? "Mono" : "Sans",
                  ),
                  str("prefix", "Bates prefix", "DOC-"),
                  numeric("digits", "Digits", 1, 12, 1, 6),
                ]),
          ]),
    ],
  }
})
