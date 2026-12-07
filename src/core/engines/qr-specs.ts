import { select, toggle, numeric, type Field, type Spec } from "../types"
const f = (key: string, label: string, initial: string): Field => ({
  type: "text",
  key,
  label,
  initial,
})
export const qrKinds = [
  "Link",
  "Text",
  "Wi-Fi",
  "Email",
  "Phone",
  "SMS",
  "Contact",
  "Location",
]
export const qrFields: Record<string, [string, string, string][]> = {
  Link: [["url", "URL", "https://example.com"]],
  Text: [["body", "Text", "Everything runs in your browser."]],
  "Wi-Fi": [
    ["ssid", "Network name (SSID)", "Home Wi-Fi"],
    ["password", "Password", ""],
  ],
  Email: [
    ["to", "To", ""],
    ["subject", "Subject", ""],
    ["message", "Message", ""],
  ],
  Phone: [["phone", "Phone number", "+1 415 555 0100"]],
  SMS: [
    ["phone", "Phone number", "+1 415 555 0100"],
    ["message", "Message", ""],
  ],
  Contact: [
    ["first", "First name", "Ada"],
    ["last", "Last name", "Lovelace"],
    ["org", "Organization", ""],
    ["job", "Job title", ""],
    ["phone", "Phone", "+1 415 555 0100"],
    ["to", "Email", ""],
    ["website", "Website", "https://example.com"],
  ],
  Location: [
    ["lat", "Latitude", "51.5007"],
    ["lon", "Longitude", "-0.1246"],
  ],
}
export const qrSpecs: Spec[] = ["qr-generator", "wifi-qr", "vcard-qr"].map(
  (id) => ({
    id,
    input: "none",
    accept: "",
    browser: true,
    fields: [
      select(
        "kind",
        "Type",
        qrKinds,
        id === "wifi-qr" ? "Wi-Fi" : id === "vcard-qr" ? "Contact" : "Link",
      ),
      ...Array.from(
        new Map(
          Object.values(qrFields)
            .flat()
            .map(([k, l, v]) => [k, f(k, l, v)]),
        ).values(),
      ),
      select("security", "Security", ["WPA", "WEP", "Open"]),
      toggle("hidden", "Hidden network"),
      select("ecc", "Error correction", ["L", "M", "Q", "H"], "M"),
      f("fg", "Foreground", "#111111"),
      f("bg", "Background", "#FFFFFF"),
      numeric("margin", "Quiet zone", 0, 10, 1, 4),
      numeric("scale", "Pixels per module", 4, 40, 1, 16),
      toggle("round", "Round dots"),
      select("format", "Export", ["SVG", "PNG", "Content"]),
    ],
  }),
)
