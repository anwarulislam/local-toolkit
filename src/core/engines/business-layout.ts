import { documents } from "./business-specs"
import { summarize, type BusinessDoc } from "./business-model"
export const docInfo = (id: string, d: BusinessDoc) => [
  [documents[id].number, d.number],
  ["Date", d.date],
  ...(documents[id].due ? [[documents[id].due!, d.due]] : []),
  ...(id === "receipt-generator" ? [["Payment method", d.method]] : []),
]
export const footnotes = (id: string, d: BusinessDoc) =>
  [
    ["Notes", d.notes],
    ["Terms", id === "packing-slip" ? "" : d.terms],
  ].filter(([, value]) => value)
const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  )
export function documentHtml(id: string, d: BusinessDoc) {
  const t = documents[id],
    { headers, rows, totals } = summarize(id, d)
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(t.title + " " + d.number)}</title><style>
 @page{size:${d.paper === "A4" ? "A4" : "letter"};margin:15mm}*{box-sizing:border-box}body{margin:0;background:white;color:#121212;font:13px/1.45 Arial,sans-serif;overflow-wrap:anywhere}article{padding:clamp(12px,5vw,36px);max-width:840px;margin:auto}header,section{display:flex;justify-content:space-between;gap:16px}header{border-bottom:3px solid;padding-bottom:16px}section{margin:18px 0}h1{font-size:clamp(20px,5vw,36px);text-transform:uppercase;margin:0;letter-spacing:-.04em}address,p{white-space:pre-line;font-style:normal;margin:0}header address,section>div:last-child{text-align:right}small,th{text-transform:uppercase;font-weight:700}small{color:#555}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}td,th{padding:6px;border-bottom:1px solid #ddd;text-align:right}td:first-child,th:first-child{text-align:left}thead{background:#111;color:white}tfoot{font-weight:bold}.totals{width:auto;min-width:62%;margin:15px 0 22px auto}.totals tr:last-child{font-weight:700;background:#ffe174}footer p{margin-bottom:12px}tr,footer p{break-inside:avoid}@media print{article{max-width:none;padding:0}*{print-color-adjust:exact}}
 </style></head><body><article><header><h1>${esc(t.title)}</h1><address><b>${esc(d.fromName)}</b>\n${esc(d.fromAddress)}</address></header><section><div><small>${esc(t.to)}</small><address><b>${esc(d.toName)}</b>\n${esc(d.toAddress)}</address></div><div>${docInfo(
   id,
   d,
 )
   .map(([k, v]) => `<div><small>${esc(k)}</small> ${esc(v)}</div>`)
   .join(
     "",
   )}</div></section><table><thead><tr>${headers.map((c) => "<th>" + esc(c) + "</th>").join("")}</tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((c) => "<td>" + esc(c) + "</td>").join("") + "</tr>").join("")}</tbody></table>${totals.length ? "<table class='totals'><tbody>" + totals.map(([k, v]) => "<tr><td>" + esc(k) + "</td><td>" + esc(v) + "</td></tr>").join("") + "</tbody></table>" : ""}<footer>${footnotes(
   id,
   d,
 )
   .map(([k, v]) => "<small>" + esc(k) + "</small><p>" + esc(v) + "</p>")
   .join("")}</footer></article></body></html>`
}
