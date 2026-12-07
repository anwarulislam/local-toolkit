import {
  CompactSign,
  decodeJwt,
  decodeProtectedHeader,
  compactVerify,
  importPKCS8,
} from "jose"
import { TOTP, URI, Secret } from "otpauth"
import type { Engine, Result } from "../types"
export function totpInfo(input: string) {
  if (!input.startsWith("otpauth://")) return null
  const t = URI.parse(input)
  if (!(t instanceof TOTP)) throw new Error("Choose a time-based TOTP URI.")
  return t
}
export const runToken: Engine = async (input, o, id): Promise<Result> => {
  const s = String(input).trim()
  if (id === "totp-generator") {
    if (!s) throw new Error("Paste a Base32 secret or a TOTP URI.")
    const uri = totpInfo(s),
      clock = Number(o.time) || Date.now(),
      otp =
        uri ||
        new TOTP({
          issuer: String(o.issuer),
          label: String(o.account) || "account",
          secret: Secret.fromBase32(s.replace(/[\s-]/g, "").toUpperCase()),
          algorithm: String(o.algorithm).replace("-", ""),
          digits: Number(o.digits),
          period: Number(o.period),
        })
    const period = otp.period * 1000
    return {
      value: otp.generate({ timestamp: clock }),
      filename: "code.txt",
      mime: "text/plain",
      metrics: {
        previous: otp.generate({ timestamp: Math.max(0, clock - period) }),
        next: otp.generate({ timestamp: clock + period }),
        remaining: Math.ceil((period - (clock % period)) / 1000),
        period: otp.period,
        uri: otp.toString(),
        secret: otp.secret.base32,
      },
    }
  }
  if (!s)
    throw new Error(
      id === "jwt-generator" ? "Enter a JSON payload." : "Paste a JWT.",
    )
  if (id === "jwt-generator") {
    const alg = String(o.algorithm),
      header = JSON.parse(String(o.header)),
      payload = JSON.parse(s)
    if (
      !header ||
      Array.isArray(header) ||
      typeof header !== "object" ||
      !payload ||
      Array.isArray(payload) ||
      typeof payload !== "object"
    )
      throw new Error("Header and payload must be JSON objects.")
    if (!o.key) throw new Error("Provide a signing key.")
    const key = alg.startsWith("HS")
      ? new TextEncoder().encode(String(o.key))
      : await importPKCS8(String(o.key), alg)
    const value = await new CompactSign(
      new TextEncoder().encode(JSON.stringify(payload)),
    )
      .setProtectedHeader({ ...header, alg })
      .sign(key)
    return {
      value,
      filename: "token.jwt",
      mime: "text/plain",
      metrics: {
        status: "Signed with " + alg + " · " + value.length + " characters",
      },
    }
  }
  const header = decodeProtectedHeader(s),
    payload = decodeJwt(s),
    signature = s.split(".")[2]
  let verified = "not verified"
  if (o.secret) {
    if (!["HS256", "HS384", "HS512"].includes(String(header.alg)))
      throw new Error("Shared-secret verification requires an HMAC token.")
    try {
      await compactVerify(s, new TextEncoder().encode(String(o.secret)), {
        algorithms: [String(header.alg)],
      })
      verified = "valid"
    } catch {
      verified = "invalid"
    }
  }
  return {
    value: JSON.stringify({ header, payload, signature, verified }, null, 2),
    filename: "decoded.json",
    mime: "application/json",
    metrics: { status: "Decoded locally · signature " + verified },
  }
}
