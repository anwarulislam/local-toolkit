import { parse } from "shell-quote"
import type { Engine } from "../types"
import {
  initialRequest,
  methods,
  bodyModes,
  type RequestModel,
  type HeaderRow,
} from "./requests-specs"
const q = JSON.stringify,
  shell = (s: string) => "'" + s.replaceAll("'", "'\\''") + "'",
  php = (s: string) =>
    "'" + s.replaceAll("\\", "\\\\").replaceAll("'", "\\'") + "'"
export function validateRequest(v: RequestModel) {
  if (
    !v ||
    typeof v.url !== "string" ||
    !methods.includes(v.method) ||
    !bodyModes.includes(v.mode) ||
    typeof v.body !== "string" ||
    !Array.isArray(v.headers)
  )
    throw Error("Invalid HTTP request.")
  const u = new URL(v.url)
  if (!["http:", "https:"].includes(u.protocol) || u.username || u.password)
    throw Error("Use an HTTP or HTTPS URL without embedded credentials.")
  if (v.headers.length > 200) throw Error("Too many headers.")
  const headers = new Headers()
  for (const h of v.headers) {
    if (typeof h?.value !== "string" || typeof h.name !== "string")
      throw Error("Invalid header.")
    if (h.enabled !== false && h.name.trim())
      headers.append(h.name.trim(), h.value)
  }
  const body =
    ["GET", "HEAD"].includes(v.method) || v.mode === "No body"
      ? undefined
      : v.body
  if (body !== undefined && !headers.has("Content-Type"))
    headers.set(
      "Content-Type",
      v.mode === "JSON"
        ? "application/json"
        : v.mode === "Form"
          ? "application/x-www-form-urlencoded"
          : "text/plain",
    )
  return { url: u.href, method: v.method, headers, body }
}
export function importCurl(s: string): RequestModel {
  const tokens = parse(s.trim().replace(/\\\r?\n/g, " "), (key) => "$" + key)
  if (tokens[0] !== "curl") throw Error("Start with curl.")
  if (
    tokens.some((t) => typeof t !== "string" && !("op" in t && t.op === "glob"))
  )
    throw Error("Only a single cURL request can be imported.")
  const args = tokens
      .slice(1)
      .map((v) =>
        typeof v === "string" ? v : "pattern" in v ? v.pattern : "",
      ),
    headers: HeaderRow[] = [],
    parts: string[] = []
  let method = "",
    url = "",
    mode = "No body"
  for (let i = 0; i < args.length; i++) {
    let t = args[i],
      inline = ""
    if (/^-[XHd].+/.test(t)) {
      inline = t.slice(2)
      t = t.slice(0, 2)
    } else if (t.startsWith("--") && t.includes("=")) {
      const j = t.indexOf("=")
      inline = t.slice(j + 1)
      t = t.slice(0, j)
    }
    const next = () => {
      const v = inline || args[++i]
      if (v === undefined) throw Error("Missing value for " + t)
      return v
    }
    switch (t) {
      case "-X":
      case "--request":
        method = next().toUpperCase()
        break
      case "-I":
      case "--head":
        method = "HEAD"
        break
      case "-H":
      case "--header": {
        const h = next(),
          j = h.indexOf(":")
        if (j < 1) throw Error("Use Name: value for headers.")
        headers.push({
          name: h.slice(0, j).trim(),
          value: h.slice(j + 1).trim(),
          enabled: true,
        })
        break
      }
      case "-d":
      case "--data":
      case "--data-raw":
      case "--data-binary":
      case "--json": {
        const d = next()
        if (t !== "--data-raw" && d.startsWith("@"))
          throw Error("Paste the body text directly.")
        parts.push(d)
        mode = t === "--json" ? "JSON" : "Form"
        break
      }
      case "--url":
        url = next()
        break
      case "--compressed":
      case "-s":
      case "--silent":
      case "--location":
      case "-L":
        break
      default:
        if (t.startsWith("-")) throw Error("Unsupported cURL option: " + t)
        if (url) throw Error("Import one URL at a time.")
        url = t
    }
  }
  const ct =
      headers.find((h) => h.name.toLowerCase() === "content-type")?.value || "",
    body = parts.join("&")
  if (parts.length && ct)
    mode = /json/i.test(ct) ? "JSON" : /urlencoded/i.test(ct) ? "Form" : "Text"
  const model = {
    url,
    method: method || (parts.length ? "POST" : "GET"),
    headers,
    body,
    mode,
  }
  validateRequest(model)
  return model
}
export function generateRequest(v: RequestModel, lang: string) {
  const r = validateRequest(v),
    h = Object.fromEntries(r.headers),
    entries = Object.entries(h),
    data = r.body,
    opts = {
      method: r.method,
      ...(entries.length ? { headers: h } : {}),
      ...(data !== undefined ? { body: data } : {}),
    },
    url = q(r.url)
  switch (lang) {
    case "cURL":
      return [
        "curl " + shell(r.url),
        ...(r.method === "GET" ? [] : ["-X " + r.method]),
        ...entries.map(([k, v]) => "-H " + shell(k + ": " + v)),
        ...(data === undefined ? [] : ["--data-raw " + shell(data)]),
      ].join(" \\\n  ")
    case "HTTPie":
      return [
        "http",
        ...(data === undefined ? [] : ["--raw", shell(data)]),
        r.method,
        shell(r.url),
        ...entries.map(([k, v]) => shell(k + ":" + v)),
      ].join(" ")
    case "fetch":
    case "Node.js":
      return (
        "const response = await fetch(" +
        url +
        ", " +
        q({ ...opts, credentials: "omit" }, null, 2) +
        ");\nconsole.log(response.status, await response.text());"
      )
    case "Axios":
      return (
        'import axios from "axios";\n\nconst response = await axios(' +
        q(
          {
            url: r.url,
            method: r.method.toLowerCase(),
            headers: h,
            ...(data !== undefined ? { data } : {}),
          },
          null,
          2,
        ) +
        ");\nconsole.log(response.status, response.data);"
      )
    case "Python":
      return (
        "import requests\n\nresponse = requests.request(" +
        q(r.method) +
        ", " +
        url +
        ", headers=" +
        q(h) +
        (data !== undefined ? ", data=" + q(data) + '.encode("utf-8")' : "") +
        ", timeout=30)\nprint(response.status_code, response.text)"
      )
    case "Go":
      return (
        'package main\n\nimport (\n    "fmt"\n    "io"\n    "net/http"' +
        (data !== undefined ? '\n    "strings"' : "") +
        "\n)\n\nfunc main() {\n    req, err := http.NewRequest(" +
        q(r.method) +
        ", " +
        url +
        ", " +
        (data !== undefined ? "strings.NewReader(" + q(data) + ")" : "nil") +
        ")\n    if err != nil { panic(err) }\n" +
        entries
          .map(([k, v]) => "    req.Header.Set(" + q(k) + ", " + q(v) + ")\n")
          .join("") +
        "    res, err := http.DefaultClient.Do(req)\n    if err != nil { panic(err) }\n    defer res.Body.Close()\n    body, err := io.ReadAll(res.Body)\n    if err != nil { panic(err) }\n    fmt.Println(res.StatusCode, string(body))\n}"
      )
    case "PHP":
      return (
        "<?php\n$ch = curl_init(" +
        php(r.url) +
        ");\ncurl_setopt_array($ch, [\n    CURLOPT_CUSTOMREQUEST => " +
        php(r.method) +
        ",\n    CURLOPT_RETURNTRANSFER => true,\n    CURLOPT_HTTPHEADER => [" +
        entries.map(([k, v]) => php(k + ": " + v)).join(", ") +
        "]" +
        (data !== undefined
          ? ",\n    CURLOPT_POSTFIELDS => " + php(data)
          : "") +
        "\n]);\n$body = curl_exec($ch);\necho curl_getinfo($ch, CURLINFO_RESPONSE_CODE), ' ', $body;\ncurl_close($ch);"
      )
    default:
      throw Error("Unknown code language.")
  }
}
export async function sendRequest(v: RequestModel, signal?: AbortSignal) {
  if (typeof window === "undefined" || typeof fetch !== "function")
    throw Error("Send requests from a browser window.")
  const r = validateRequest(v),
    start = performance.now(),
    res = await fetch(r.url, {
      method: r.method,
      headers: r.headers,
      body: r.body,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      mode: "cors",
      signal,
    }),
    reader = res.body?.getReader(),
    decoder = new TextDecoder()
  let raw = "",
    bytes = 0
  try {
    if (reader)
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        bytes += value.byteLength
        if (bytes > 8 * 1024 * 1024) {
          await reader.cancel()
          throw Error("Response exceeds the 8 MiB preview limit.")
        }
        raw += decoder.decode(value, { stream: true })
      }
    raw += decoder.decode()
  } finally {
    reader?.releaseLock()
  }
  return {
    status: res.status,
    statusText: res.statusText,
    headers: Object.fromEntries(res.headers),
    ms: Math.round(performance.now() - start),
    bytes,
    raw,
  }
}
export const runRequest: Engine = async (input, o, _id, ctx) => {
  const model =
    input === ""
      ? initialRequest
      : o.syntax === "cURL"
        ? importCurl(String(input))
        : JSON.parse(String(input))
  if (o.action === "Send")
    return {
      value: JSON.stringify(await sendRequest(model, ctx?.signal), null, 2),
      mime: "application/json",
      filename: "response.json",
    }
  return {
    value: generateRequest(model, String(o.language)),
    mime: "text/plain",
    filename: "request.txt",
  }
}
