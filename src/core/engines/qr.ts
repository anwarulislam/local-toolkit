import QRCode from "qrcode"
import type { Engine, Options } from "../types"
export function qrContent(o: Options) {
  const s = (k: string) => String(o[k] ?? "").trim(),
    wifi = (x: string) => x.replace(/[\\;,":]/g, "\\$&"),
    vc = (x: string) =>
      x
        .replace(/\\/g, "\\\\")
        .replace(/\r?\n/g, "\\n")
        .replace(/[;,]/g, "\\$&"),
    phone = s("phone").replace(/[\s()-]/g, "")
  switch (o.kind) {
    case "Link":
      return s("url")
    case "Text":
      return String(o.body ?? "")
    case "Wi-Fi":
      return (
        "WIFI:T:" +
        (o.security === "Open" ? "nopass" : o.security) +
        ";S:" +
        wifi(s("ssid")) +
        ";" +
        (o.security === "Open" ? "" : "P:" + wifi(s("password")) + ";") +
        (o.hidden ? "H:true;" : "") +
        ";"
      )
    case "Email": {
      const q = [
        ["subject", s("subject")],
        ["body", s("message")],
      ]
        .filter(([, v]) => v)
        .map(([k, v]) => k + "=" + encodeURIComponent(v))
        .join("&")
      return "mailto:" + s("to") + (q ? "?" + q : "")
    }
    case "Phone":
      return "tel:" + phone
    case "SMS":
      return "SMSTO:" + phone + ":" + s("message")
    case "Location": {
      const lat = s("lat"),
        lon = s("lon")
      if (
        !lat ||
        !lon ||
        !Number.isFinite(+lat) ||
        !Number.isFinite(+lon) ||
        Math.abs(+lat) > 90 ||
        Math.abs(+lon) > 180
      )
        throw new Error("Enter valid latitude and longitude.")
      return "geo:" + lat + "," + lon
    }
    case "Contact":
      return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        "N:" + vc(s("last")) + ";" + vc(s("first")) + ";;;",
        "FN:" + vc([s("first"), s("last")].filter(Boolean).join(" ")),
        ...(
          [
            ["ORG", "org"],
            ["TITLE", "job"],
            ["TEL;TYPE=CELL", "phone"],
            ["EMAIL", "to"],
            ["URL", "website"],
          ] as const
        )
          .filter(([, k]) => s(k))
          .map(([p, k]) => p + ":" + vc(s(k))),
        "END:VCARD",
      ].join("\n")
    default:
      throw new Error("Unknown QR content type.")
  }
}
export function qrMatrix(o: Options) {
  const content = qrContent(o),
    bytes = new TextEncoder().encode(content).length
  if (!bytes) throw new Error("Enter content for the QR code.")
  if (bytes > 4000) throw new Error("This content is too long for a QR code.")
  const qr = QRCode.create(
    [{ mode: "byte", data: new TextEncoder().encode(content) }],
    {
      errorCorrectionLevel: String(o.ecc) as "L" | "M" | "Q" | "H",
    },
  )
  return { content, qr, bytes }
}
export const runQr: Engine = async (_, o) => {
  const { content, qr, bytes } = qrMatrix(o),
    size = qr.modules.size,
    m = Number(o.margin),
    scale = Number(o.scale),
    units = size + 2 * m,
    width = units * scale,
    fg = String(o.fg),
    bg = String(o.bg)
  if (!/^#[0-9a-f]{6}$/i.test(fg) || !/^#[0-9a-f]{6}$/i.test(bg))
    throw new Error("Use six-digit foreground and background colors.")
  const metrics = { content, version: qr.version, modules: size, width, bytes },
    format = o.format
  if (format === "Content")
    return {
      value: content,
      filename: "qr-content.txt",
      mime: "text/plain",
      metrics,
    }
  const each = (draw: (x: number, y: number, round: boolean) => void) => {
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (qr.modules.get(y, x))
          draw(
            x + m,
            y + m,
            !!o.round &&
              !(
                (x < 7 && y < 7) ||
                (x >= size - 7 && y < 7) ||
                (x < 7 && y >= size - 7)
              ),
          )
  }
  if (format === "SVG") {
    let path = "",
      dots = ""
    each((x, y, r) => {
      if (r)
        dots += '<circle cx="' + (x + 0.5) + '" cy="' + (y + 0.5) + '" r=".5"/>'
      else path += "M" + x + " " + y + "h1v1h-1z"
    })
    return {
      value:
        '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        width +
        '" height="' +
        width +
        '" viewBox="0 0 ' +
        units +
        " " +
        units +
        '"><rect width="100%" height="100%" fill="' +
        bg +
        '"/><g fill="' +
        fg +
        '"><path d="' +
        path +
        '"/>' +
        dots +
        "</g></svg>",
      mime: "image/svg+xml",
      filename: "qr-code.svg",
      metrics,
    }
  }
  const c = new OffscreenCanvas(width, width),
    ctx = c.getContext("2d")
  if (!ctx) throw new Error("Canvas is unavailable.")
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, width)
  ctx.scale(scale, scale)
  ctx.fillStyle = fg
  each((x, y, r) => {
    if (!r) ctx.fillRect(x, y, 1, 1)
    else {
      ctx.beginPath()
      ctx.arc(x + 0.5, y + 0.5, 0.5, 0, 2 * Math.PI)
      ctx.fill()
    }
  })
  return {
    value: await c.convertToBlob({ type: "image/png" }),
    filename: "qr-code.png",
    mime: "image/png",
    metrics,
  }
}
