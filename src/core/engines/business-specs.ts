import { select, type Spec } from "../types"
type Template = {
  title: string
  prefix: string
  number: string
  from: string
  to: string
  due?: string
  days?: number
  note: string
}
const base = {
  title: "Invoice",
  prefix: "INV",
  number: "Invoice no.",
  from: "From",
  to: "Bill to",
  note: "Thank you for your business!",
}
const invoice = { ...base, due: "Due date", days: 14 }
export const documents: Record<string, Template> = {
  "invoice-generator": invoice,
  "invoice-hours": invoice,
  "quote-generator": {
    ...base,
    title: "Quote",
    prefix: "QT",
    number: "Quote no.",
    to: "Prepared for",
    due: "Valid until",
    days: 30,
    note: "Prices are valid until the date above.",
  },
  "bill-generator": {
    ...base,
    title: "Bill",
    prefix: "BILL",
    number: "Bill no.",
    to: "Customer",
  },
  "receipt-generator": {
    ...base,
    title: "Receipt",
    prefix: "RCT",
    number: "Receipt no.",
    from: "Issued by",
    to: "Received from",
    note: "Thank you for your payment.",
  },
  "credit-note": {
    ...base,
    title: "Credit note",
    prefix: "CN",
    number: "Credit note no.",
    to: "Credit to",
    note: "This credit will be applied to your next invoice or refunded on request.",
  },
  "purchase-order": {
    ...base,
    title: "Purchase order",
    prefix: "PO",
    number: "PO no.",
    from: "Ordered by",
    to: "Vendor",
    due: "Deliver by",
    days: 14,
    note: "Please confirm this order and the delivery date.",
  },
  "proforma-invoice": {
    ...base,
    title: "Proforma invoice",
    prefix: "PRO",
    number: "Proforma no.",
    due: "Valid until",
    days: 14,
    note: "Prices are valid until the date above.",
  },
  "packing-slip": {
    ...base,
    title: "Packing slip",
    prefix: "ORD",
    number: "Order no.",
    to: "Ship to",
  },
  "expense-report": {
    ...base,
    title: "Expense report",
    prefix: "EXP",
    number: "Report no.",
    from: "Employee",
    to: "Submitted to",
  },
}
export const currencies =
  "USD EUR GBP INR JPY CAD AUD CHF CNY SGD AED BRL MXN ZAR SEK NZD".split(" ")
export const businessSpecs: Spec[] = Object.keys(documents).map((id) => ({
  id,
  input: "text",
  accept: ".ltkdoc",
  note: "Pass a JSON document with items, or an empty string for the example. All processing stays local.",
  fields: [select("format", "Output", ["PDF", "HTML", "JSON"])],
}))
