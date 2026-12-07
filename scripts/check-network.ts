import type { Browser } from "playwright-core"
export async function checkNetwork(browser: Browser, url: URL) {
  const p = await browser.newPage()
  try {
    const go = (id: string) => p.goto(new URL("/tools/" + id + "/", url).href)
    for (const [id, text] of [
      ["subnet-calculator", "192.168.1.0/24"],
      ["cidr-splitter", "192.168.1.192/26"],
      ["ip-range-to-cidr", "10.0.0.40/32"],
      ["ipv6-calculator", "2001:db8:85a3:0:ffff:ffff:ffff:ffff"],
      ["ip-converter", "134744072"],
    ]) {
      await go(id)
      await p.locator("code,pre").filter({ hasText: text }).first().waitFor()
    }
    await go("chmod-calculator")
    await p.getByLabel("Octal", { exact: true }).fill("600")
    await p
      .getByRole("checkbox", { name: "Owner execute", exact: true })
      .click()
    await p.getByText("chmod 700 file", { exact: true }).waitFor()
    await p.getByLabel("Symbolic", { exact: true }).fill("rwxr-x---")
    await p.getByText("chmod 750 file", { exact: true }).waitFor()
  } finally {
    await p.close()
  }
}
