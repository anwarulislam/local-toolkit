import { query } from "jsonpath-rfc9535"
import type { Engine } from "../types"
import { runJson } from "./json"
type J = null | boolean | number | string | J[] | { [key: string]: J }
const obj = (x: J): x is { [k: string]: J } =>
  x !== null && typeof x === "object" && !Array.isArray(x)
function compactPath(v: J, sep: string) {
  const out: Record<string, J> = Object.create(null)
  function walk(value: J, path: string, depth: number) {
    if (depth > 200) throw new Error("JSON nesting exceeds 200 levels.")
    const entries =
      value && typeof value === "object" ? Object.entries(value) : []
    if (!entries.length) {
      if (Object.hasOwn(out, path))
        throw new Error(
          "Two keys produce the same path. Try another separator.",
        )
      out[path] = value
      return
    }
    for (const [k, c] of entries)
      walk(
        c,
        Array.isArray(value)
          ? path + "[" + k + "]"
          : !k || k.includes(sep) || k.includes("[") || k.includes("]")
            ? path + "[" + JSON.stringify(k) + "]"
            : path
              ? path + sep + k
              : k,
        depth + 1,
      )
  }
  if (v === null || typeof v !== "object") return v
  if (!Object.keys(v).length) return v
  walk(v, "", 0)
  return out
}
function expandPath(v: J, sep: string): J {
  if (!obj(v)) return v
  const pairs = Object.entries(v)
  if (!pairs.length) return {}
  const root: J = /^\[\d+\]/.test(pairs[0][0]) ? [] : Object.create(null)
  for (const [path, value] of pairs) {
    const keys: (string | number)[] = []
    for (let pos = 0; pos < path.length;) {
      if (path[pos] === sep) {
        pos++
        continue
      }
      if (path[pos] === "[") {
        const match = /^\[(?:(\d+)|("(?:\\.|[^"\\])*"))\]/.exec(path.slice(pos))
        if (!match) throw new Error("Invalid bracket in " + path)
        if (match[1] !== undefined) {
          const n = Number(match[1])
          if (n > 100000) throw new Error("Array index exceeds 100,000.")
          keys.push(n)
        } else keys.push(JSON.parse(match[2]) as string)
        pos += match[0].length
      } else {
        let end = pos + 1
        while (end < path.length && path[end] !== sep && path[end] !== "[")
          end++
        keys.push(path.slice(pos, end))
        pos = end
      }
    }
    if (!keys.length) keys.push("")
    if (keys.length > 200) throw new Error("JSON nesting exceeds 200 levels.")
    let cur = root
    for (const [n, key] of keys.entries()) {
      if (
        !cur ||
        typeof cur !== "object" ||
        Array.isArray(cur) !== (typeof key === "number")
      )
        throw new Error("Conflicting paths at " + path)
      const record = cur as Record<string, J>,
        k = String(key)
      if (n === keys.length - 1) {
        if (Object.hasOwn(record, k))
          throw new Error("Conflicting paths at " + path)
        Object.defineProperty(record, k, {
          value,
          enumerable: true,
          writable: true,
          configurable: true,
        })
        break
      }
      if (!Object.hasOwn(record, k))
        Object.defineProperty(record, k, {
          value: typeof keys[n + 1] === "number" ? [] : Object.create(null),
          enumerable: true,
          writable: true,
          configurable: true,
        })
      cur = record[k]
    }
  }
  return root
}
function tsShape(value: J) {
  const definitions: string[] = [],
    used = new Set<string>()
  function type(values: J[], hint: string, depth: number): string {
    if (depth > 120) throw new Error("Type nesting exceeds 120 levels.")
    if (!values.length) return "unknown"
    const variants: string[] = [],
      objects = values.filter(obj),
      arrays = values.filter(Array.isArray)
    for (const v of values)
      if (v === null || typeof v !== "object") {
        const t = v === null ? "null" : typeof v
        if (!variants.includes(t)) variants.push(t)
      }
    if (objects.length) {
      const base =
        hint
          .replace(/[^A-Za-z0-9]+/g, " ")
          .trim()
          .split(" ")
          .map((w) => w.slice(0, 1).toUpperCase() + w.slice(1))
          .join("")
          .replace(/^(?=\d)/, "T") || "Value"
      let name = base,
        n = 2
      while (used.has(name)) name = base + n++
      used.add(name)
      const keys = new Set(objects.flatMap(Object.keys)),
        lines = Array.from(keys, (k) => {
          const found = objects
            .filter((o) => Object.hasOwn(o, k))
            .map((o) => o[k])
          return (
            "  " +
            (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)) +
            (found.length < objects.length ? "?" : "") +
            ": " +
            type(found, k, depth + 1) +
            ";"
          )
        })
      definitions.push(
        "export interface " + name + " {\n" + lines.join("\n") + "\n}",
      )
      variants.push(name)
    }
    if (arrays.length) {
      const inner = type(
        arrays.flat(),
        hint === "Root" ? "Item" : hint,
        depth + 1,
      )
      variants.push((inner.includes(" | ") ? "(" + inner + ")" : inner) + "[]")
    }
    return variants.join(" | ")
  }
  const root = type([value], "Root", 0)
  if (!obj(value)) definitions.push("export type Root = " + root + ";")
  return definitions.join("\n\n")
}
export const runJsonTools: Engine = async (input, o) => {
  const raw = String(input),
    mode = String(o.operation),
    indent = Number(o.indent),
    sep = String(o.separator)
  let result = "",
    status = "Valid JSON",
    name = "result.json",
    mime = "application/json"
  if (mode === "Escape as string") result = JSON.stringify(raw)
  else if (mode === "Minify" || mode === "Sort keys") {
    const r = await runJson(
      raw,
      {
        layout: mode === "Minify" ? "Compact" : "Expanded",
        indent: indent + " spaces",
        sort: mode === "Sort keys",
      },
      "json-formatter",
    )
    result = String(r.value)
    if (mode === "Minify") {
      const enc = new TextEncoder(),
        n = enc.encode(raw).length,
        m = enc.encode(result).length
      status = n + " → " + m + " bytes (" + Math.round((m / n - 1) * 100) + "%)"
    }
  } else {
    let v: J
    try {
      v = JSON.parse(raw, (_, x: unknown) => {
        if (
          typeof x === "number" &&
          (!Number.isFinite(x) ||
            (Number.isInteger(x) && !Number.isSafeInteger(x)))
        )
          throw new RangeError(
            "Numeric value exceeds JavaScript precision. Quote large integers to preserve their digits.",
          )
        return x
      }) as J
    } catch (e) {
      if (e instanceof SyntaxError) await runJson(raw, {}, "json-validator")
      throw e
    }
    if (mode === "Unescape string") {
      result = typeof v === "string" ? v : raw
      name = "result.txt"
      mime = "text/plain"
    } else if (mode === "To TypeScript") {
      result = tsShape(v)
      name = "types.ts"
      mime = "text/plain"
    } else {
      let out: J
      if (mode === "Flatten") out = compactPath(v, sep)
      else if (mode === "Unflatten") out = expandPath(v, sep)
      else {
        if (String(o.path).length > 2000)
          throw new Error("JSONPath exceeds 2,000 characters.")
        out = query(v, String(o.path)) as J[]
        status = out.length + (out.length === 1 ? " match" : " matches")
      }
      result = JSON.stringify(out, null, indent)
    }
  }
  return { value: result, mime, filename: name, metrics: { status } }
}
