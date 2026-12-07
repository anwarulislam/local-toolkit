import type { Engine, Options, Result } from "../types"
import { utmFields, urlReaders } from "./url-tools-specs"
export type Pair = [string, string]
const markers = new Set(
  "fbclid gclid dclid gbraid wbraid msclkid twclid igshid mc_cid mc_eid ref_src si _hsenc _hsmi".split(
    " ",
  ),
)
const tracking = (k: string) => /^utm_/i.test(k) || markers.has(k.toLowerCase())
function address(raw: string) {
  let val = raw.trim()
  if (!val) throw new Error("Enter a URL.")
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(val)) {
    if (!/^([^\s/?#]+\.)+[^\s/?#]+(?:[/:?#]|$)/.test(val))
      throw new Error("This doesn’t look like a valid URL.")
    val = "https://" + val
  }
  try {
    return new URL(val)
  } catch {
    throw new Error("This doesn’t look like a valid URL.")
  }
}
export function readLink(raw: string, o: Options) {
  const u = address(raw),
    v = new URL(u.href),
    params = [...u.searchParams].map(([key, value]) => ({
      key,
      value,
      tracking: tracking(key),
    })),
    removed: string[] = []
  const keep = new URLSearchParams()
  for (const p of params) {
    if (o.all || p.tracking) removed.push(p.key)
    else keep.append(p.key, p.value)
  }
  if (removed.length) v.search = keep.toString()
  if (o.fragment && u.hash) {
    removed.push(u.hash)
    v.hash = ""
  }
  const parts: Pair[] = [
    ["Protocol", u.protocol],
    ["Host", u.hostname],
    [
      "Port",
      u.port ||
        {
          "https:": "443 (default)",
          "http:": "80 (default)",
          "ftp:": "21 (default)",
        }[u.protocol] ||
        "-",
    ],
    ["Path", u.pathname],
  ]
  const segments = u.pathname
    .split("/")
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s)
      } catch {
        return s
      }
    })
    .join(" / ")
  if (segments && segments !== u.pathname.slice(1))
    parts.push(["Segments", segments])
  parts.push(
    ["Query", u.search || "-"],
    ["Fragment", u.hash || "-"],
    ["Origin", u.origin],
  )
  return { parts, params, removed, clean: v.href }
}
export function buildQuery(base: string, pairs: Pair[], plus: boolean) {
  if (
    !Array.isArray(pairs) ||
    pairs.length > 2000 ||
    pairs.some(
      (p) =>
        !Array.isArray(p) ||
        p.length !== 2 ||
        p.some((v) => typeof v !== "string"),
    )
  )
    throw new Error("Use up to 2,000 key/value pairs.")
  const enc = (s: string) => {
      const v = encodeURIComponent(s)
      return plus ? v.replaceAll("%20", "+") : v
    },
    entries = pairs.filter(([k]) => k.trim()),
    q = entries.map(([k, v]) => enc(k) + "=" + enc(v)).join("&"),
    stem = base.trim().split(/[?#]/)[0]
  return { value: stem ? stem + (q ? "?" + q : "") : q, count: entries.length }
}
export function buildUtm(base: string, o: Options) {
  const u = address(base)
  for (const [key] of utmFields) {
    const k = "utm_" + key,
      v = String(o[key] || "").trim()
    if (v) u.searchParams.set(k, v)
    else u.searchParams.delete(k)
  }
  return u.href
}
export function githubLink(input: string) {
  const raw = input
      .trim()
      .replace(/^git@github\.com:/i, "https://github.com/")
      .replace(/^ssh:\/\/git@github\.com\//i, "https://github.com/"),
    u = address(raw),
    host = u.hostname.toLowerCase(),
    sections = u.pathname.split("/").filter(Boolean),
    [owner, repoRaw = "", kind = "", key = "", ...tail] = sections,
    repo = repoRaw.replace(/\.git$/, "")
  if (
    ![
      "github.com",
      "www.github.com",
      "raw.githubusercontent.com",
      "gist.github.com",
    ].includes(host) ||
    !owner
  )
    throw new Error(
      "Enter a GitHub repository, file, issue, release or gist URL.",
    )
  let type = "repo",
    ref = "",
    path = "",
    number = ""
  const gist = host === "gist.github.com",
    links: Pair[] = []
  if (gist) {
    type = "gist"
    ref = repo
  } else if (!repo) type = "user"
  else if (host === "raw.githubusercontent.com") {
    type = "file"
    ref = kind
    path = [key, ...tail].join("/")
  } else if (kind === "tree" || kind === "blob") {
    type = kind === "tree" ? "tree" : "file"
    ref = key
    path = tail.join("/")
  } else if ((kind === "pull" || kind === "issues") && key) {
    type = kind === "pull" ? "pull" : "issue"
    number = key
  } else if (kind === "commit") {
    type = "commit"
    ref = key
  } else if (kind === "releases") {
    type = "release"
    ref = key === "tag" ? tail.join("/") : ""
  }
  const parts: Pair[] = [
    ["Type", type],
    ["Owner", owner],
  ]
  if (!gist && repo) parts.push(["Repository", repo])
  if (number) parts.push(["Number", number])
  if (ref) parts.push(["Ref", ref])
  if (path) parts.push(["Path", path])
  if (repo && !gist) {
    const home = "https://github.com/" + owner + "/" + repo
    links.push(
      ["Repository", home],
      ["Clone (HTTPS)", home + ".git"],
      ["Clone (SSH)", "git@github.com:" + owner + "/" + repo + ".git"],
    )
    if (type === "file") {
      links.push(
        [
          "Raw file",
          "https://raw.githubusercontent.com/" +
            owner +
            "/" +
            repo +
            "/" +
            ref +
            "/" +
            path,
        ],
        ["Blob", home + "/blob/" + ref + "/" + path],
      )
    }
    if (ref && type !== "release")
      links.push(["ZIP of this ref", home + "/archive/" + ref + ".zip"])
    links.push(["Issues", home + "/issues"], ["Pull requests", home + "/pulls"])
  }
  return {
    parts,
    links,
    status: type + " · " + owner + "/" + (gist ? "" : repo),
  }
}
export const runUrlTools: Engine = (input, o, id): Result => {
  const s = String(input),
    base = { filename: id + ".txt", mime: "text/plain" }
  if (urlReaders.includes(id)) {
    const data = readLink(s, o)
    return id === "url-parser" || id === "query-string-parser"
      ? {
          value: JSON.stringify(
            id === "url-parser" ? data : data.params,
            null,
            2,
          ),
          filename: id + ".json",
          mime: "application/json",
          metrics: { Parameters: data.params.length },
        }
      : {
          value: data.clean,
          ...base,
          metrics: { Removed: data.removed.length },
        }
  }
  if (id === "utm-builder") return { value: buildUtm(s, o), ...base }
  if (id === "github-url-parser")
    return {
      value: JSON.stringify(githubLink(s), null, 2),
      filename: id + ".json",
      mime: "application/json",
    }
  const q = buildQuery(s, JSON.parse(String(o.pairs)), !!o.plus)
  return { value: q.value, ...base, metrics: { Parameters: q.count } }
}
