import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("SQL uses dialect formatting and preserves quoted whitespace in compact mode", async () => {
  const s = "select 'a  b' as msg, count(*) from sales where x=2 group by msg;"
  expect((await runTool("sql-formatter", s)).value).toContain(
    "\n  'a  b' AS msg,",
  )
  expect((await runTool("sql-minifier", s)).value).toBe(
    "select 'a  b' as msg,count(*)from sales where x=2 group by msg;",
  )
  expect(
    (await runTool("sql-minifier", "select $$two  words$$; -- keep\nselect 2;"))
      .value,
  ).toContain("-- keep\nselect")
})
test("YAML streams, XML validation and mixed content", async () => {
  expect(
    JSON.parse(String((await runTool("yaml-json", "a: 1\n---\nb: 2")).value)),
  ).toEqual([{ a: 1 }, { b: 2 }])
  await expect(runTool("xml-validator", "<a><b></a>")).rejects.toThrow()
  expect(
    (await runTool("xml-formatter", "<r><p>Use <b>this</b> text.</p><e/></r>"))
      .value,
  ).toContain("Use <b>this</b> text.")
  expect(
    (await runTool("xml-validator", "<r><b/></r>")).metrics?.status,
  ).toContain("2 elements · depth 2")
})
test("HTML and CSS editors preserve literal content, nested rules and meaningful spaces", async () => {
  expect(
    (
      await runTool(
        "html-minifier",
        "<pre> a  b\n c</pre><p><b>A</b> <i>B</i></p>",
      )
    ).value,
  ).toContain("<pre> a  b\n c</pre><p><b>A</b> <i>B</i></p>")
  expect(
    (
      await runTool(
        "html-formatter",
        "<main><h1>Dhaka</h1><p>A <em>short</em> paragraph.</p></main>",
      )
    ).value,
  ).toBe(
    "<main>\n  <h1>\n    Dhaka\n  </h1>\n  <p>\n    A <em>short</em> paragraph.\n  </p>\n</main>\n",
  )
  expect(
    (await runTool("css-formatter", ".card{color:red;padding:4px  8px}")).value,
  ).toBe(".card {\n  color: red;\n  padding: 4px 8px\n}\n")
})
