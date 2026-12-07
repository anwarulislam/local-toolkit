import { expect, test } from "bun:test"
import { runTool } from "../src/core"
import { githubLink, readLink, buildQuery } from "../src/core/engines/url-tools"
test("remove tracking and preserve repeated ordinary parameters, order and fragments", async () => {
  const s =
    "https://demo.example/p%20q/?q=one&q=two&gclid=2&dclid=3&mc_cid=4&ref=5&fbclid=6&utm_demo=7#part"
  const r = readLink(s, {})
  expect(r.clean).toBe("https://demo.example/p%20q/?q=one&q=two&ref=5#part")
  expect(r.removed).toEqual(["gclid", "dclid", "mc_cid", "fbclid", "utm_demo"])
  expect(r.params.filter((p) => p.key === "q")).toHaveLength(2)
  expect(
    (await runTool("utm-cleaner", s, { all: true, fragment: true })).value,
  ).toBe("https://demo.example/p%20q/")
  expect(() => readLink("?q=one", {})).toThrow("valid URL")
})
test("query builder replaces the previous query and fragment; UTM builder preserves both", async () => {
  expect(
    buildQuery(
      "https://example.org/p?x=1#more",
      [
        ["q", "a b"],
        ["q", "C++ & tea"],
      ],
      true,
    ).value,
  ).toBe("https://example.org/p?q=a+b&q=C%2B%2B+%26+tea")
  expect(buildQuery("", [["q", "a b"]], false).value).toBe("q=a%20b")
  expect(
    (
      await runTool(
        "utm-builder",
        "https://example.org/x?keep=1&utm_source=old#part",
        { source: "A & B" },
      )
    ).value,
  ).toBe(
    "https://example.org/x?keep=1&utm_source=A+%26+B&utm_medium=email&utm_campaign=spring-launch#part",
  )
})
test("GitHub honors hostname boundaries, SSH remotes and raw files", () => {
  expect(githubLink("git@github.com:acme/tools.git").status).toBe(
    "repo · acme/tools",
  )
  expect(
    githubLink(
      "https://raw.githubusercontent.com/acme/tools/main/some/file.txt",
    ).links,
  ).toContainEqual([
    "Blob",
    "https://github.com/acme/tools/blob/main/some/file.txt",
  ])
  expect(
    githubLink("https://github.com/acme/tools/pull/14").parts,
  ).toContainEqual(["Number", "14"])
  expect(() =>
    githubLink("https://github.com.example.invalid/acme/tools"),
  ).toThrow("Enter a GitHub")
})
