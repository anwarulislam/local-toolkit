import { test, expect } from "bun:test"
import { runTool } from "../src/core"
test("network arithmetic handles boundary prefixes and minimal covering CIDRs", async () => {
  const subnet = JSON.parse(
    String(
      (await runTool("subnet-calculator", "192.168.1.10 255.255.255.0")).value,
    ),
  )
  expect(subnet.Network).toBe("192.168.1.0/24")
  expect(subnet["Usable hosts"]).toBe("254")
  expect(
    JSON.parse(
      String((await runTool("subnet-calculator", "192.0.2.0/31")).value),
    )["Usable hosts"],
  ).toBe("2")
  expect(
    String((await runTool("cidr-splitter", "192.168.1.10/24")).value).split(
      "\n",
    ),
  ).toHaveLength(4)
  expect(
    String(
      (await runTool("ip-range-to-cidr", "0.0.0.0", { end: "255.255.255.255" }))
        .value,
    ),
  ).toBe("0.0.0.0/0")
  expect(
    JSON.parse(String((await runTool("ip-converter", "0x08080808")).value))
      .Integer,
  ).toBe("134744072")
  expect(
    JSON.parse(
      String((await runTool("ipv6-calculator", "2001:db8::1/64")).value),
    ).Last,
  ).toBe("2001:db8::ffff:ffff:ffff:ffff")
})
test("Unix permission bits and symbolic changes preserve special flags", async () => {
  const r = JSON.parse(
    String(
      (await runTool("chmod-calculator", "rwsr-xr-x", { expr: "g+w,o-x" }))
        .value,
    ),
  )
  expect(r.Octal).toBe("4755")
  expect(r.expression).toBe("4774")
  expect(r.files).toBe("644")
  expect(r.folders).toBe("755")
})
