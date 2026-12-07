import ip from "ipaddr.js"
import type { Engine, Result } from "../types"
const full = 0xffffffffn,
  v4 = (v: string) => {
    if (!ip.IPv4.isValidFourPartDecimal(v))
      throw new Error("Enter a dotted-decimal IPv4 address.")
    return ip.IPv4.parse(v)
      .toByteArray()
      .reduce((a, b) => (a << 8n) + BigInt(b), 0n)
  },
  fmt = (v: bigint) =>
    [24n, 16n, 8n, 0n].map((n) => Number((v >> n) & 255n)).join("."),
  prefixMask = (p: number) => full ^ (2n ** BigInt(32 - p) - 1n),
  binary = (n: bigint) =>
    n.toString(2).padStart(32, "0").match(/.{8}/g)!.join("."),
  typeNames: Record<string, string> = {
    private: "Private (RFC 1918)",
    reserved: "Reserved",
    unicast: "Public unicast",
    loopback: "Loopback",
    linkLocal: "Link-local",
    multicast: "Multicast",
    uniqueLocal: "Unique local",
    unspecified: "Unspecified",
    documentation: "Documentation",
    broadcast: "Broadcast",
    ipv4Mapped: "IPv4-mapped",
  }
export function bitsToSymbol(n: number) {
  return [0, 1, 2]
    .map((i) => {
      const x = (n >> (6 - i * 3)) & 7,
        sp = n & (1 << (11 - i))
      return (
        (x & 4 ? "r" : "-") +
        (x & 2 ? "w" : "-") +
        (sp
          ? x & 1
            ? i === 2
              ? "t"
              : "s"
            : i === 2
              ? "T"
              : "S"
          : x & 1
            ? "x"
            : "-")
      )
    })
    .join("")
}
export function parsePerm(s: string) {
  if (/^[0-7]{1,4}$/.test(s)) return parseInt(s, 8)
  if (!/^[r-][w-][xSs-][r-][w-][xSs-][r-][w-][xTt-]$/.test(s))
    throw new Error(
      "Enter an octal mode or nine symbolic permission characters.",
    )
  let n = 0
  ;[0, 1, 2].forEach((i) => {
    const v = s.slice(i * 3, i * 3 + 3)
    n |=
      ((v[0] === "r" ? 4 : 0) |
        (v[1] === "w" ? 2 : 0) |
        (/[xst]/.test(v[2]) ? 1 : 0)) <<
      (6 - i * 3)
    if (/[sStT]/.test(v[2])) n |= 1 << (11 - i)
  })
  return n
}
export function changePerm(n: number, expr: string) {
  for (const token of expr
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)) {
    const m = /^([ugoa]*)([+\-=])([rwxXst]*)$/.exec(token)
    if (!m) throw new Error("Invalid chmod expression.")
    const who = m[1] && !m[1].includes("a") ? m[1] : "ugo",
      v = m[3]
    let mask = 0,
      scope = 0
    for (const c of who) {
      const i = "ugo".indexOf(c),
        shift = 6 - i * 3,
        special = 1 << (11 - i)
      scope |= (7 << shift) | special
      mask |=
        ((v.includes("r") ? 4 : 0) |
          (v.includes("w") ? 2 : 0) |
          (v.includes("x") || (v.includes("X") && n & 0o111) ? 1 : 0)) <<
        shift
      if (v.includes(i === 2 ? "t" : "s")) mask |= special
    }
    n = m[2] === "+" ? n | mask : m[2] === "-" ? n & ~mask : (n & ~scope) | mask
  }
  return n
}
export const runNet: Engine = (input, o, id): Result => {
  const s = String(input).trim()
  let data: Record<string, string> = {},
    list: string[] = [],
    status = "Local address arithmetic"
  if (id === "chmod-calculator") {
    const n = parsePerm(s),
      mode = n.toString(8).padStart(3, "0"),
      sym = bitsToSymbol(n)
    let result = "",
      fileMask = "",
      dirMask = ""
    try {
      result = changePerm(n, String(o.expr)).toString(8).padStart(3, "0")
    } catch {}
    if (/^[0-7]{1,3}$/.test(String(o.mask))) {
      const mask = parseInt(String(o.mask), 8)
      fileMask = (0o666 & ~mask).toString(8).padStart(3, "0")
      dirMask = (0o777 & ~mask).toString(8).padStart(3, "0")
    }
    const file = String(o.file),
      arg =
        /^[\w./-]+$/.test(file) && !file.startsWith("-")
          ? file
          : "-- '" + file.replaceAll("'", "'\\''") + "'"
    data = {
      Octal: mode,
      Symbolic: sym,
      Command: "chmod " + mode + " " + arg,
      expression: result,
      files: fileMask,
      folders: dirMask,
    }
    status = mode + " · " + sym
  } else if (o.mode === "IPv6") {
    const [h, p = "128"] = s.split("/")
    if (!ip.IPv6.isValid(h) || !/^\d+$/.test(p) || +p > 128)
      throw new Error("Enter an IPv6 address with a prefix from 0 to 128.")
    const a = ip.IPv6.parse(h),
      bytes = a.toByteArray(),
      h32 = bytes.map((b) => b.toString(16).padStart(2, "0")).join(""),
      v = BigInt("0x" + h32),
      size = 1n << BigInt(128 - +p),
      start = (v / size) * size,
      fmt = (x: bigint) =>
        ip.IPv6.parse(
          x.toString(16).padStart(32, "0").match(/.{4}/g)!.join(":"),
        ).toRFC5952String()
    data = {
      Compressed: a.toRFC5952String(),
      Expanded: h32.match(/.{4}/g)!.join(":"),
      Network: fmt(start) + "/" + p,
      First: fmt(start),
      Last: fmt(start + size - 1n),
      Addresses: "2^" + (128 - +p),
      Type: h32.startsWith("20010db8")
        ? "Documentation"
        : typeNames[a.range()] || a.range(),
      "Reverse DNS": h32.split("").reverse().join(".") + ".ip6.arpa",
    }
  } else if (o.mode === "Convert IP") {
    const n = /^0x[\da-f]{1,8}$/i.test(s) || /^\d+$/.test(s) ? BigInt(s) : v4(s)
    if (n > full) throw new Error("Value exceeds 32 bits.")
    const address = fmt(n)
    data = {
      "Dotted decimal": address,
      Integer: String(n),
      Hex: "0x" + n.toString(16).padStart(8, "0"),
      Binary: binary(n),
      "IPv4-mapped IPv6": "::ffff:" + address,
      "Reverse DNS": address.split(".").reverse().join(".") + ".in-addr.arpa",
    }
  } else if (o.mode === "Range → CIDR") {
    let start = v4(s)
    const end = v4(String(o.end))
    if (start > end) throw new Error("Last address precedes first.")
    while (start <= end) {
      let size = start ? start & -start : 1n << 32n
      while (size > end - start + 1n) size >>= 1n
      list.push(fmt(start) + "/" + (33 - size.toString(2).length))
      start += size
    }
    status = list.length + " CIDR blocks"
  } else {
    const [addr, raw = "32"] = s.split(/[/\s]+/),
      v = v4(addr)
    let p = Number(raw)
    if (raw.includes(".")) {
      const mask = v4(raw).toString(2).padStart(32, "0")
      if (!/^1*0*$/.test(mask)) throw new Error("Non-contiguous netmask.")
      p = mask.replaceAll("0", "").length
    }
    if (!Number.isInteger(p) || p < 0 || p > 32)
      throw new Error("Prefix must be between 0 and 32.")
    const mask = prefixMask(p),
      start = v & mask,
      size = 1n << BigInt(32 - p),
      last = start + size - 1n,
      range = ip.IPv4.parse(addr).range()
    if (o.mode === "Split") {
      const dest = Number(o.prefix)
      if (dest < p) throw new Error("New prefix must be at least /" + p)
      const step = 1n << BigInt(32 - dest),
        count = Number(size / step)
      for (let i = 0; i < Math.min(count, 4096); i++)
        list.push(fmt(start + BigInt(i) * step) + "/" + dest)
      status =
        count + " subnets" + (count > 4096 ? " · showing first 4,096" : "")
    } else {
      const first = Number(v >> 24n)
      data = {
        Network: fmt(start) + "/" + p,
        Netmask: fmt(mask),
        Wildcard: fmt(full ^ mask),
        Broadcast: fmt(last),
        "Usable range":
          fmt(p < 31 ? start + 1n : start) +
          ": " +
          fmt(p < 31 ? last - 1n : last),
        "Usable hosts": String(p < 31 ? size - 2n : size),
        "Total addresses": String(size),
        Type: typeNames[range] || range,
        Class:
          first < 128
            ? "A"
            : first < 192
              ? "B"
              : first < 224
                ? "C"
                : first < 240
                  ? "D"
                  : "E",
        Binary: binary(v),
      }
    }
  }
  return {
    value: list.length ? list.join("\n") : JSON.stringify(data, null, 2),
    filename: id + (list.length ? ".txt" : ".json"),
    mime: list.length ? "text/plain" : "application/json",
    metrics: { status, list: list.length },
  }
}
