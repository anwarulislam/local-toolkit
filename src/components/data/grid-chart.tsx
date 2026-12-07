"use client"
import { useEffect, useRef } from "react"
import * as echarts from "echarts/core"
import { BarChart, LineChart, ScatterChart, PieChart } from "echarts/charts"
import { GridComponent, TooltipComponent } from "echarts/components"
import { SVGRenderer } from "echarts/renderers"
import { Segments } from "../editors/codec-workspace"
import { MenuSelect } from "../menu-select"
import { Button } from "../ui/button"
import { Field, FieldLabel } from "../ui/field"
import { chartTypes, measures } from "@/core/engines/data-grid-specs"
import { downloadResult } from "../pdf/use-document"
import type { GridProps } from "./grid-types"
echarts.use([
  BarChart,
  LineChart,
  ScatterChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  SVGRenderer,
])
export function GridChart({
  d,
  o,
  update,
}: Pick<GridProps, "d" | "o" | "update">) {
  const root = useRef<HTMLDivElement>(null),
    chart = useRef<echarts.EChartsType | null>(null),
    kind = String(o.chart),
    x = Number(o.x),
    y = Number(o.y)
  useEffect(() => {
    if (!root.current) return
    const app = echarts.init(root.current, undefined, { renderer: "svg" })
    chart.current = app
    const theme = getComputedStyle(document.documentElement),
      axis = theme.color,
      seriesColor = getComputedStyle(root.current).color,
      rows = kind === "Histogram" ? d.bins : d.chart,
      scatter = kind === "Scatter",
      pie = kind === "Pie"
    app.setOption({
      animation: false,
      textStyle: { color: axis },
      color: [seriesColor, "#e39744", "#23a3a3", "#a477d5", "#698dd3"],
      tooltip: {
        trigger: pie || scatter ? "item" : "axis",
        renderMode: "richText",
      },
      grid: { containLabel: true, left: 30, right: 24, top: 20, bottom: 30 },
      ...(!pie
        ? {
            xAxis: {
              type: scatter ? "value" : "category",
              ...(!scatter ? { data: rows.map((v) => v[0]) } : {}),
              name: d.cols[x],
              nameLocation: "middle",
              nameGap: 26,
              axisLabel: { color: axis },
            },
            yAxis: { type: "value", axisLabel: { color: axis } },
          }
        : {}),
      series: [
        pie
          ? {
              type: "pie",
              radius: "75%",
              data: rows.map(([name, value]) => ({ name, value })),
            }
          : scatter
            ? { type: "scatter", data: d.points }
            : {
                type: ["Line", "Area"].includes(kind) ? "line" : "bar",
                data: rows.map((v) => v[1]),
                ...(kind === "Area" ? { areaStyle: {} } : {}),
              },
      ],
    })
    const ro = new ResizeObserver(() => app.resize())
    ro.observe(root.current)
    return () => {
      ro.disconnect()
      app.dispose()
      chart.current = null
    }
  }, [d, kind, x])
  async function save(png: boolean) {
    const svg = chart.current?.renderToSVGString()
    if (!svg) return
    if (!png) {
      downloadResult(svg, "image/svg+xml", "chart.svg")
      return
    }
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }))
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      const c = document.createElement("canvas")
      c.width = img.width || 850
      c.height = img.height || 420
      const ctx = c.getContext("2d")!
      ctx.fillStyle = "#fff"
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(img, 0, 0)
      c.toBlob(
        (b) => b && downloadResult(b, "image/png", "chart.png"),
        "image/png",
      )
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  return (
    <div className="grid gap-3">
      <Segments
        label="Chart type"
        choices={chartTypes}
        value={kind}
        change={(v) => update("chart", v)}
      />
      <div className="editor-toolbar">
        {[
          ["x", "Group by (X)"],
          ...(kind === "Scatter" || o.measure !== "Count"
            ? [["y", "Value (Y)"]]
            : []),
        ].map(([k, label]) => (
          <Field className="w-auto" key={k}>
            <FieldLabel>{label}</FieldLabel>
            <MenuSelect
              label={label}
              options={d.cols.map((name, i) => ({
                value: String(i),
                label: name,
              }))}
              value={String(k === "x" ? x : y)}
              change={(v) => update(k, +v)}
            />
          </Field>
        ))}
        <Field className="w-auto">
          <FieldLabel>Measure</FieldLabel>
          <MenuSelect
            label="Measure"
            options={measures}
            value={String(o.measure)}
            change={(v) => update("measure", v)}
          />
        </Field>
        <Button variant="outline" onClick={() => void save(true)}>
          PNG
        </Button>
        <Button variant="outline" onClick={() => void save(false)}>
          SVG
        </Button>
      </div>
      <div
        className="h-80 min-w-0 text-primary"
        ref={root}
        role="img"
        aria-label={kind + " chart"}
      />
      <small>Charts reflect the current search and filters.</small>
    </div>
  )
}
