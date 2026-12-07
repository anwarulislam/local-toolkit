import { select, numeric, type Field, type Spec } from "../types"
export const tokenAlgs = [
  "HS256",
  "HS384",
  "HS512",
  "RS256",
  "RS384",
  "RS512",
  "PS256",
  "ES256",
  "ES384",
  "EdDSA",
]
const field = (key: string, label: string, initial = ""): Field => ({
  key,
  label,
  initial,
  type: "text",
})
export const tokenSpecs: Spec[] = [
  ...["jwt-decoder", "jwt-inspect"].map((id): Spec => ({
    id,
    input: "text",
    accept: "text/plain,.jwt",
    fields: [field("secret", "Shared secret")],
  })),
  {
    id: "jwt-generator",
    input: "text",
    accept: "application/json",
    example: '{\n  "sub": "1234567890",\n  "name": "Ada Lovelace"\n}',
    fields: [
      select("algorithm", "Algorithm", tokenAlgs),
      field("header", "Header", '{\n  "typ": "JWT"\n}'),
      field("key", "Signing key", "local-development-example-only-32-bytes"),
    ],
  },
  {
    id: "totp-generator",
    input: "text",
    accept: "text/plain",
    fields: [
      select("algorithm", "Algorithm", ["SHA-1", "SHA-256", "SHA-512"]),
      select("digits", "Digits", ["6", "8"]),
      select("period", "Period", ["30", "60"]),
      field("issuer", "Issuer"),
      field("account", "Account", "account"),
      numeric("time", "Unix time (milliseconds)", 0, 8640000000000000, 1, 0),
    ],
  },
]
