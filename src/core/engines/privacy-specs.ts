import { select, toggle, numeric, type Field, type Spec } from "../types"
const txt = (key: string, label: string, initial = ""): Field => ({
  key,
  label,
  initial,
  type: "text",
})
export const redactions: Record<string, string> = {
    email: "Email addresses",
    phone: "Phone numbers",
    card: "Payment card numbers",
    iban: "IBANs",
    ip: "IP addresses",
    url: "URLs",
    ssn: "US Social Security numbers",
  },
  replacementModes = ["█████", "[EMAIL]", "•••• 4242"],
  modes = ["Password", "Passphrase", "Random string", "Secret key"],
  alphabets: Record<string, string> = {
    "A-z 0-9": "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
    "a-z 0-9": "abcdefghijklmnopqrstuvwxyz0123456789",
    Hex: "0123456789abcdef",
    Digits: "0123456789",
    Base58: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz",
    Custom: "",
  }
export const privacySpecs: Spec[] = [
  {
    id: "text-redactor",
    input: "text",
    accept: "text/*,.txt",
    example:
      "Hi team: the customer is Ada Lovelace (ada.lovelace@example.com, +44 20 7946 0958).\nShe paid with card 4242 4242 4242 4242 and asked for a refund to IBAN GB82 WEST 1234 5698 7654 32.\nServer logs show requests from 203.0.113.42. Ticket: https://support.example.com/t/88231",
    fields: [
      ...Object.entries(redactions).map(([k, n]) => toggle(k, n, k !== "url")),
      select("style", "Replace with", replacementModes),
      txt(
        "words",
        "Also redact these words or names (one per line)",
        "Ada Lovelace",
      ),
    ],
  },
  {
    id: "passphrase-generator",
    input: "none",
    accept: "",
    fields: [
      select("mode", "Mode", modes, "Passphrase"),
      numeric("words", "Words", 3, 12, 1, 6),
      txt("separator", "Separator", "-"),
      toggle("cap", "Capitalize words", true),
      toggle("digit", "Add a digit", true),
      numeric("length", "Length", 1, 256, 1, 20),
      toggle("lower", "Lowercase a–z", true),
      toggle("upper", "Uppercase A–Z", true),
      toggle("digits", "Digits 0–9", true),
      toggle("symbols", "Symbols !@#", true),
      toggle("avoid", "Avoid look-alikes (Il1O0)", true),
      select("alphabet", "Character set", Object.keys(alphabets)),
      txt("custom", "Custom alphabet", alphabets["A-z 0-9"]),
      select("bits", "Key size", ["128", "192", "256", "384", "512"], "256"),
      numeric("count", "How many", 1, 50, 1, 5),
    ],
  },
  {
    id: "hash-generator",
    input: "text-or-files",
    accept: "",
    fields: [
      select("format", "Encoding", ["Hex", "Base64"]),
      toggle("upper", "Uppercase"),
      toggle("hmac", "HMAC"),
      txt("secret", "Secret key"),
    ],
  },
]
