import { expect, test } from "bun:test"
import { runTool } from "../src/core"
test("matches the reference QR data, versions and export sizes", async () => {
  for (const [id, version, width, bytes] of [
    ["qr-generator", 2, 528, 19],
    ["wifi-qr", 3, 592, 28],
    ["vcard-qr", 7, 848, 121],
  ] as const) {
    const r = await runTool(id)
    expect(r.mime).toBe("image/svg+xml")
    expect(r.metrics).toMatchObject({ version, width, bytes })
  }
  const r = await runTool("wifi-qr", "", {
    ssid: "a;b",
    hidden: true,
    format: "Content",
  })
  expect(r.value).toBe("WIFI:T:WPA;S:a\\;b;P:;H:true;;")
  expect(
    (
      await runTool("qr-generator", "", {
        kind: "Email",
        subject: "a b",
        message: "C & D",
        format: "Content",
      })
    ).value,
  ).toBe("mailto:?subject=a%20b&body=C%20%26%20D")
})
