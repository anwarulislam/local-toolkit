import type { Browser } from "playwright-core"
import { urlReaders } from "../src/core/engines/url-tools-specs"
export async function checkUrlTools(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    for (const id of [
      ...urlReaders,
      "github-url-parser",
      "utm-builder",
      "query-string-builder",
    ]) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      if (urlReaders.includes(id)) {
        await p
          .getByRole("textbox", { name: "URL", exact: true })
          .fill("https://unit.example/p?q=1&q=2&utm_source=news#part")
        await p.getByRole("checkbox", { name: "Remove #fragment" }).check()
        await p
          .getByText("https://unit.example/p?q=1&q=2", { exact: true })
          .waitFor()
      } else if (id === "github-url-parser") {
        await p
          .getByLabel("GitHub URL", { exact: true })
          .fill("https://github.com/acme/tools/blob/main/test.ts")
        await p
          .getByRole("cell", {
            name: "https://raw.githubusercontent.com/acme/tools/main/test.ts",
            exact: true,
          })
          .waitFor()
      } else if (id === "utm-builder") {
        await p.getByLabel("Website URL").fill("https://example.org/p?x=1#f")
        await p.getByLabel("Source *", { exact: true }).fill("A & B")
        await p
          .getByText(
            "https://example.org/p?x=1&utm_source=A+%26+B&utm_medium=email&utm_campaign=spring-launch#f",
            { exact: true },
          )
          .waitFor()
      } else {
        await p.getByLabel("Base URL (optional)").fill("")
        await p.getByRole("button", { name: "Add parameter" }).click()
        await p.getByLabel("Key 3").fill("q")
        await p.getByLabel("Value 3").fill("C++")
        await p.getByRole("checkbox", { name: "Encode spaces as +" }).check()
        await p
          .getByText("q=local+first+tools&page=2&q=C%2B%2B", { exact: true })
          .waitFor()
      }
    }
  } finally {
    await p.close()
  }
}
