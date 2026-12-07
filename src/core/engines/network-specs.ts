import { select, numeric, type Field, type Spec } from "../types"
export const netModes = [
    "Subnet",
    "Split",
    "Range → CIDR",
    "IPv6",
    "Convert IP",
  ],
  netIds = [
    "subnet-calculator",
    "cidr-splitter",
    "ip-range-to-cidr",
    "ipv6-calculator",
    "ip-converter",
  ],
  netSamples = [
    "192.168.1.10/24",
    "192.168.1.10/24",
    "10.0.0.5",
    "2001:db8:85a3::8a2e:370:7334/64",
    "8.8.8.8",
  ]
const f = (key: string, label: string, initial: string): Field => ({
  key,
  label,
  initial,
  type: "text",
})
export const netSpecs: Spec[] = [
  ...netIds.map((id, i): Spec => ({
    id,
    input: "text",
    accept: "text/plain",
    example: netSamples[i],
    fields: [
      select("mode", "Mode", netModes, netModes[i]),
      numeric("prefix", "New prefix", 0, 32, 1, 26),
      f("end", "Last address", "10.0.0.40"),
    ],
  })),
  {
    id: "chmod-calculator",
    input: "text",
    accept: "text/plain",
    example: "755",
    fields: [
      f("file", "File", "file"),
      f("expr", "Apply a chmod expression", "u+x,go-w"),
      f("mask", "umask", "022"),
    ],
  },
]
