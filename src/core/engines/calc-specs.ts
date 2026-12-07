import { select, type Field, type Spec } from "../types"
const val = (key: string, label: string, initial: string): Field => ({
  type: "text",
  key,
  label,
  initial,
})
export const formulas: Record<string, [string, string, string, string]> = {
  "profit-margin": ["Revenue", "100", "Cost", "60"],
  "markup-calculator": ["Selling price", "100", "Cost", "80"],
  "commission-calculator": ["Sales", "2000", "Commission (%)", "5"],
  "roi-calculator": ["Final proceeds", "125", "Initial investment", "100"],
  "roas-calculator": ["Attributed revenue", "400", "Ad spend", "100"],
  "conversion-rate": ["Conversions", "15", "Visits", "300"],
  "ctr-calculator": ["Clicks", "20", "Impressions", "1000"],
  "cpm-calculator": ["Ad spend", "50", "Impressions", "10000"],
  "cpc-calculator": ["Ad spend", "50", "Clicks", "100"],
  "percentage-calculator": ["Value", "200", "Percentage", "15"],
  "percentage-change": ["Initial value", "80", "Final value", "100"],
  "discount-calculator": ["List price", "50", "Discount (%)", "20"],
  "tip-calculator": ["Bill", "80", "Tip (%)", "15"],
  "unit-price": ["Price", "9", "Quantity", "6"],
  "vat-calculator": ["Net price", "100", "Tax (%)", "20"],
  "split-bill": ["Total bill", "90", "People", "3"],
  "px-to-rem": ["Pixels", "24", "Root font size (px)", "16"],
  "dpi-calculator": ["Pixels", "3000", "Length in inches", "10"],
  "exponent-calculator": ["Base", "2", "Exponent", "10"],
  "logarithm-calculator": ["Value", "1000", "Base", "10"],
  "modulo-calculator": ["Dividend", "17", "Divisor", "5"],
}
// Multipliers express each unit in the family's base unit.
export const units: Record<string, Record<string, string>> = {
  "length-converter": {
    m: "1",
    km: "1000",
    cm: "0.01",
    mm: "0.001",
    in: "0.0254",
    ft: "0.3048",
    yd: "0.9144",
    mi: "1609.344",
  },
  "weight-converter": {
    kg: "1",
    g: "0.001",
    mg: "0.000001",
    lb: "0.45359237",
    oz: "0.028349523125",
    tonne: "1000",
  },
  "temperature-converter": { "°C": "1", "°F": "1", K: "1" },
  "speed-converter": {
    "km/h": "1",
    "m/s": "3.6",
    mph: "1.609344",
    kn: "1.852",
  },
  "area-converter": {
    "m²": "1",
    "km²": "1000000",
    ha: "10000",
    "ft²": "0.09290304",
    acre: "4046.8564224",
  },
  "volume-converter": {
    L: "1",
    mL: "0.001",
    "m³": "1000",
    "US gal": "3.785411784",
    "US fl oz": "0.0295735295625",
  },
  "bytes-converter": {
    B: "1",
    kB: "1000",
    MB: "1000000",
    GB: "1000000000",
    KiB: "1024",
    MiB: "1048576",
    GiB: "1073741824",
  },
}
const spec = (id: string, fields: Field[]): Spec => ({
  id,
  input: "none",
  fields,
  accept: "",
})
export const calcSpecs = [
  ...Object.entries(formulas).map(([id, [a, av, b, bv]]) =>
    spec(id, [val("a", a, av), val("b", b, bv)]),
  ),
  ...Object.entries(units).map(([id, table]) => {
    const keys = Object.keys(table)
    return spec(id, [
      val("value", "Value", "1"),
      select("from", "From", keys),
      select("to", "To", keys, keys[1]),
    ])
  }),
  spec("contrast-checker", [
    val("foreground", "Text color (HEX)", "#000000"),
    val("background", "Background color (HEX)", "#ffffff"),
  ]),
  spec("break-even-calculator", [
    val("fixed", "Fixed costs", "1000"),
    val("price", "Price per unit", "10"),
    val("variable", "Variable cost per unit", "6"),
  ]),
]
