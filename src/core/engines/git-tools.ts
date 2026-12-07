import semver from "semver"
import { gitCommands, templates } from "./git-data"
import type { Engine } from "../types"
const levels = [
  "major",
  "minor",
  "patch",
  "premajor",
  "preminor",
  "prepatch",
  "prerelease",
] as const
export const runGitTools: Engine = (input, o, id) => {
  const s = String(input).trim()
  let value = "",
    status = "",
    cmd = "",
    mime = "text/plain",
    name = id + ".txt"
  if (id.startsWith("semver-")) {
    const v = semver.parse(s)
    if (!v) throw new Error("Invalid semantic version.")
    const other = String(o.compare).trim(),
      range = String(o.range).trim()
    const c = other && semver.valid(other) ? semver.compare(v, other) : null
    const result = {
      parts: {
        major: v.major,
        minor: v.minor,
        patch: v.patch,
        "pre-release": v.prerelease.join(".") || "-",
        build: v.build.join(".") || "-",
      },
      next: Object.fromEntries(
        levels.map((l) => [
          l,
          semver.inc(v, l, {}, String(o.pre) || undefined) ||
            "Invalid identifier",
        ]),
      ),
      comparison: other
        ? c === null
          ? "Invalid comparison version"
          : s + " " + (c < 0 ? "<" : c > 0 ? ">" : "=") + " " + other
        : "",
      range: range
        ? semver.validRange(range)
          ? (semver.satisfies(v, range) ? "satisfies " : "does not satisfy ") +
            range
          : "Invalid range"
        : "",
    }
    value = JSON.stringify(result, null, 2)
    mime = "application/json"
    name = id + ".json"
    status = "Valid SemVer" + (v.prerelease.length ? " (pre-release)" : "")
  } else if (id === "git-branch-name") {
    const slug = (v: string) =>
      v
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .replace(/[^A-Za-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
    const tail = [slug(String(o.ticket)), slug(s).toLowerCase()]
      .filter(Boolean)
      .join("-")
    value = tail ? (o.type === "(none)" ? "" : o.type + "/") + tail : ""
    cmd = value ? "git switch -c " + value : ""
    status = value.length + " characters"
  } else if (id === "conventional-commit") {
    const head =
        String(o.type) +
        (o.scope ? "(" + String(o.scope).trim() + ")" : "") +
        (o.breaking ? "!" : "") +
        ": " +
        s,
      issues = String(o.issues)
        .split(/[,\s]+/)
        .filter(Boolean)
        .map((i) => "Refs: " + (/^\d+$/.test(i) ? "#" : "") + i),
      foot = [
        o.breaking && String(o.change).trim()
          ? "BREAKING CHANGE: " + String(o.change).trim()
          : "",
        ...issues,
      ]
        .filter(Boolean)
        .join("\n"),
      paras = [head, String(o.body).trim(), foot].filter(Boolean)
    if (s) {
      value = paras.join("\n\n")
      const esc = (p: string) =>
        '"' + p.replace(/["\\$`]/g, (c) => "\\" + c) + '"'
      cmd = "git commit " + paras.map((p) => "-m " + esc(p)).join(" ")
    }
    status = o.breaking
      ? "Next release: major bump"
      : o.type === "feat"
        ? "Next release: minor bump"
        : ["fix", "perf"].includes(String(o.type))
          ? "Next release: patch bump"
          : "No automatic version bump"
  } else if (id === "gitignore-generator") {
    const used = new Set<string>(),
      sections: string[] = []
    let count = 0
    Object.entries(templates).forEach(([label, rules], i) => {
      if (o["t" + i]) {
        count++
        const lines = rules.filter((v) => !used.has(v) && !!used.add(v))
        if (lines.length) sections.push("# " + label + "\n" + lines.join("\n"))
      }
    })
    if (s) {
      const custom = s.split(/\r?\n/).filter(Boolean)
      sections.push("# Custom rules\n" + custom.join("\n"))
      custom.forEach((v) => used.add(v))
    }
    value = sections.join("\n\n") + (sections.length ? "\n" : "")
    status = count + " templates · " + used.size + " rules"
    name = ".gitignore"
  } else {
    const hits = gitCommands.filter(
      (row) =>
        (o.section === "All" || row[1] === o.section) &&
        row.join(" ").toLowerCase().includes(s.toLowerCase()),
    )
    value = JSON.stringify(hits)
    status = hits.length + " of " + gitCommands.length + " entries"
    mime = "application/json"
    name = "git-commands.json"
  }
  return { value, filename: name, mime, metrics: { status, command: cmd } }
}
