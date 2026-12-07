import Decimal from "decimal.js"
import { currencies, documents } from "./business-specs"
export type Line = {
  description: string
  quantity: string
  price: string
  date: string
}
export type BusinessDoc = ReturnType<typeof initialDocument>
export type DocKey = Exclude<keyof BusinessDoc, "items">
const localDay = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-")
export function initialDocument(id: string, now = new Date()) {
  const t = documents[id],
    date = localDay(now),
    due = new Date(now)
  due.setDate(due.getDate() + (t.days ?? 0))
  const rows =
    id === "invoice-hours"
      ? [
          ["Design consulting (hours)", "12.5", "120"],
          ["Development (hours)", "20", "140"],
        ]
      : id === "expense-report"
        ? [
            ["Flight to client site", "1", "420"],
            ["Hotel: 2 nights", "2", "165"],
            ["Meals", "1", "86.4"],
          ]
        : [
            ["Website design", "1", "2400"],
            ["Logo & brand assets", "1", "900"],
            ["Hosting (12 months)", "12", "15"],
          ]
  return {
    number: t.prefix + "-" + now.getFullYear() + "-001",
    date,
    due: localDay(due),
    currency: "USD",
    paper: "Letter",
    quantityLabel: id === "invoice-hours" ? "Hours" : "Qty",
    method: "Card",
    fromName: "Your Studio LLC",
    fromAddress:
      "123 Market Street\nSan Francisco, CA 94103\nhello@yourstudio.com",
    toName: "Client Company Inc.",
    toAddress: "500 Oak Avenue\nAustin, TX 78701",
    taxLabel: "Tax",
    taxRate: "8.5",
    discount: "0",
    discountType: "%",
    shipping: "0",
    notes: t.note,
    terms:
      t.title === "Invoice"
        ? "Payment due within 14 days. Bank transfer to: Example Bank · IBAN XX00 0000 0000 0000"
        : "",
    items: rows.map(([description, quantity, price]): Line => ({
      description,
      quantity,
      price,
      date,
    })),
  }
}
export function readDocument(id: string, raw: string) {
  const doc = initialDocument(id)
  if (!raw.trim()) return doc
  const v: unknown = JSON.parse(raw)
  if (typeof v !== "object" || !v || Array.isArray(v))
    throw new Error("Expected a document object.")
  const keys = Object.keys(doc) as (keyof BusinessDoc)[]
  for (const [k, val] of Object.entries(v)) {
    if (!keys.includes(k as keyof BusinessDoc))
      throw new Error("Unknown document field: " + k)
    if (k === "items") {
      if (!Array.isArray(val) || val.length > 1000)
        throw new Error("Expected up to 1,000 line items.")
      doc.items = val.map((row: unknown) => {
        if (!row || typeof row !== "object" || Array.isArray(row))
          throw new Error("Invalid line item.")
        const i = { description: "", quantity: "1", price: "0", date: doc.date }
        for (const [key, x] of Object.entries(row)) {
          if (
            !Object.hasOwn(i, key) ||
            !(typeof x === "string" || typeof x === "number")
          )
            throw new Error("Invalid item field: " + key)
          i[key as keyof Line] = String(x)
        }
        return i
      })
    } else if (typeof val === "string" || typeof val === "number")
      doc[k as DocKey] = String(val)
    else throw new Error("Invalid document field: " + k)
  }
  if (
    !currencies.includes(doc.currency) ||
    !["Letter", "A4"].includes(doc.paper) ||
    !["%", "Amount"].includes(doc.discountType)
  )
    throw new Error("Invalid currency, paper size or discount type.")
  return doc
}
function decimal(s: string) {
  const t = s.trim()
  if (!t) return new Decimal(0)
  if (t.length > 30 || !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t))
    throw new Error("Please enter valid quantities and amounts.")
  return new Decimal(t)
}
export function summarize(id: string, d: BusinessDoc) {
  const packing = id === "packing-slip",
    expense = id === "expense-report",
    money = (x: Decimal) =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: d.currency,
      }).format(x.toNumber())
  const amounts = d.items.map((i) =>
      packing ? new Decimal(0) : decimal(i.quantity).times(decimal(i.price)),
    ),
    subtotal = amounts.reduce((s, a) => s.plus(a), new Decimal(0)),
    units = d.items.reduce(
      (s, i) => s.plus(decimal(i.quantity)),
      new Decimal(0),
    )
  const adjustments = !packing && !expense,
    discount = adjustments
      ? Decimal.min(
          subtotal,
          Decimal.max(
            0,
            d.discountType === "%"
              ? subtotal.times(decimal(d.discount)).div(100)
              : decimal(d.discount),
          ),
        )
      : new Decimal(0),
    tax = adjustments
      ? subtotal.minus(discount).times(decimal(d.taxRate)).div(100)
      : new Decimal(0),
    shipping = adjustments ? decimal(d.shipping) : new Decimal(0),
    total = subtotal.minus(discount).plus(tax).plus(shipping)
  const totals: [string, string][] = [["Subtotal", money(subtotal)]]
  if (!discount.isZero()) totals.push(["Discount", "−" + money(discount)])
  if (!tax.isZero())
    totals.push([(d.taxLabel || "Tax") + " (" + d.taxRate + "%)", money(tax)])
  if (!shipping.isZero()) totals.push(["Shipping", money(shipping)])
  totals.push(["Total", money(total)])
  const headers = [
    ...(expense ? ["Date"] : []),
    "Description",
    d.quantityLabel || "Qty",
    ...(packing ? [] : ["Price", "Amount"]),
  ]
  const rows = d.items.map((i, n) => [
    ...(expense ? [i.date] : []),
    i.description,
    i.quantity,
    ...(packing ? [] : [money(decimal(i.price)), money(amounts[n])]),
  ])
  return {
    headers,
    rows,
    totals: packing ? [] : totals,
    total: money(total),
    units: units.toString(),
    status: packing
      ? d.items.length + " lines · " + units + " items"
      : d.items.length + " items · total " + money(total),
  }
}
