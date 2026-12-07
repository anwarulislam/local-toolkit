import type { Browser } from "playwright-core"
import assert from "node:assert/strict"
import { requestIds } from "../src/core/engines/requests-specs"
export async function checkRequests(browser: Browser, url: URL) {
  const p = await browser.newPage()
  let sends = 0
  try {
    await p.route("https://example.test/fruit", async (route) => {
      sends++
      assert.equal(route.request().method(), "POST")
      assert.equal(route.request().postData(), '{"name":"Pear"}')
      await route.fulfill({
        status: 201,
        headers: {
          "content-type": "application/json",
          "access-control-allow-origin": "*",
        },
        body: '{"ok":true}',
      })
    })
    for (const id of requestIds) {
      await p.goto(new URL("/tools/" + id + "/", url).href)
      if (id !== "curl-converter")
        await p
          .getByRole("button", { name: "Import cURL", exact: true })
          .click()
      const d = p.getByRole("dialog")
      await d
        .getByRole("textbox", { name: "cURL", exact: true })
        .fill(
          "curl 'https://example.test/fruit' -X POST -H 'Content-Type: application/json' --data-raw '{\"name\":\"Pear\"}'",
        )
      await d.getByRole("button", { name: "Import", exact: true }).click()
      await p
        .getByRole("button", { name: "Headers & body", exact: true })
        .click()
      assert.equal(
        await p.getByLabel("Request body").inputValue(),
        '{"name":"Pear"}',
      )
      await p.getByRole("button", { name: "Code", exact: true }).click()
      await p.getByRole("button", { name: "Python", exact: true }).click()
      assert.match(
        await p.getByLabel("Generated code").innerText(),
        /requests\.request\("POST"/,
      )
      if (id === "http-client") {
        assert.equal(sends, 0)
        await p.getByRole("button", { name: "Send", exact: true }).click()
        await p.getByRole("heading", { name: /201/ }).waitFor()
        assert.match(
          await p.getByLabel("Response content").innerText(),
          /"ok": true/,
        )
      }
    }
    assert.equal(sends, 1)
  } finally {
    await p.close()
  }
}
