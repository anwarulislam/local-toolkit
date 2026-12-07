import { base64, base64nopad, base64urlnopad } from "@scure/base"
import type { Engine } from "../types"
export type KeyOutput = {
  public: string
  private: string
  pubName: string
  privName: string
}
const enc = new TextEncoder(),
  bytes = (v: string) => Uint8Array.from(base64urlnopad.decode(v)),
  join = (...a: Uint8Array[]) => {
    const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0))
    let i = 0
    for (const b of a) {
      out.set(b, i)
      i += b.length
    }
    return out
  },
  uint = (v: number) => {
    const bytes = new Uint8Array(4)
    new DataView(bytes.buffer).setUint32(0, v)
    return bytes
  },
  str = (v: Uint8Array | string) => {
    const b = typeof v === "string" ? enc.encode(v) : v
    return join(uint(b.length), b)
  },
  mp = (b: Uint8Array) => {
    let i = 0
    while (i < b.length && b[i] === 0) i++
    b = b.subarray(i)
    return str(b[0] & 128 ? join(Uint8Array.of(0), b) : b)
  },
  pem = (name: string, b: Uint8Array) =>
    "-----BEGIN " +
    name +
    "-----\n" +
    (base64.encode(b).match(/.{1,64}/g) || []).join("\n") +
    "\n-----END " +
    name +
    "-----\n"
export const runKeygen: Engine = async (_, o) => {
  const type = String(o.type),
    ed = type.startsWith("Ed"),
    rsa = type.startsWith("RSA"),
    curve = type.endsWith("384") ? "P-384" : "P-256",
    comment = String(o.comment).replace(/[\r\n]/g, " "),
    alg = ed
      ? { name: "Ed25519" }
      : rsa
        ? {
            name: "RSASSA-PKCS1-v1_5",
            modulusLength: Number(type.split(" ")[1]),
            publicExponent: Uint8Array.of(1, 0, 1),
            hash: "SHA-256",
          }
        : { name: "ECDSA", namedCurve: curve }
  const keys = (await crypto.subtle.generateKey(alg, true, [
    "sign",
    "verify",
  ])) as CryptoKeyPair
  const [pub, priv, spki, pkcs8] = await Promise.all([
      crypto.subtle.exportKey("jwk", keys.publicKey),
      crypto.subtle.exportKey("jwk", keys.privateKey),
      crypto.subtle.exportKey("spki", keys.publicKey),
      crypto.subtle.exportKey("pkcs8", keys.privateKey),
    ]),
    d = bytes(priv.d!),
    tag = ed
      ? "ssh-ed25519"
      : rsa
        ? "ssh-rsa"
        : "ecdsa-sha2-nistp" + curve.slice(2),
    base = ed ? "id_ed25519" : rsa ? "id_rsa" : "id_ecdsa",
    prefix = str(tag)
  let pubBlob: Uint8Array<ArrayBuffer>, privatePart: Uint8Array<ArrayBuffer>
  if (ed) {
    const x = bytes(pub.x!)
    pubBlob = join(prefix, str(x))
    privatePart = join(pubBlob, str(join(d, x)))
  } else if (rsa) {
    const n = mp(bytes(pub.n!)),
      e = mp(bytes(pub.e!))
    pubBlob = join(prefix, e, n)
    privatePart = join(
      prefix,
      n,
      e,
      mp(d),
      mp(bytes(priv.qi!)),
      mp(bytes(priv.p!)),
      mp(bytes(priv.q!)),
    )
  } else {
    const point = join(Uint8Array.of(4), bytes(pub.x!), bytes(pub.y!))
    pubBlob = join(prefix, str("nistp" + curve.slice(2)), str(point))
    privatePart = join(pubBlob, mp(d))
  }
  const check = crypto.getRandomValues(new Uint8Array(4)),
    plain = join(check, check, privatePart, str(comment)),
    pad = Uint8Array.from(
      { length: (8 - (plain.length % 8)) % 8 },
      (_, i) => i + 1,
    ),
    container = join(
      enc.encode("openssh-key-v1\0"),
      str("none"),
      str("none"),
      str(""),
      uint(1),
      str(pubBlob),
      str(join(plain, pad)),
    ),
    fp =
      "SHA256:" +
      base64nopad.encode(
        new Uint8Array(await crypto.subtle.digest("SHA-256", pubBlob)),
      ),
    formats: Record<string, KeyOutput> = {
      OpenSSH: {
        public:
          tag + " " + base64.encode(pubBlob) + (comment ? " " + comment : ""),
        private: pem("OPENSSH PRIVATE KEY", container),
        pubName: base + ".pub",
        privName: base,
      },
      PEM: {
        public: pem("PUBLIC KEY", new Uint8Array(spki)),
        private: pem("PRIVATE KEY", new Uint8Array(pkcs8)),
        pubName: "public.pem",
        privName: "private.pem",
      },
      JWK: {
        public: JSON.stringify(pub, null, 2),
        private: JSON.stringify(priv, null, 2),
        pubName: "public.jwk.json",
        privName: "private.jwk.json",
      },
    }
  return {
    value: JSON.stringify(formats),
    filename: "key-pair.json",
    mime: "application/json",
    metrics: { fingerprint: fp, status: type + " key pair generated locally" },
  }
}
