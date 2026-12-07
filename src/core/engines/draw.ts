import type { Engine, Options } from "../types"
// Rejection sampling avoids modulo bias for both small and large intervals.
function rng() {
  const buf = new Uint32Array(512)
  let i = buf.length
  const next = () => {
    if (i === buf.length) {
      crypto.getRandomValues(buf)
      i = 0
    }
    return buf[i++]
  }
  return (n: number) => {
    if (!Number.isSafeInteger(n) || n < 1)
      throw new Error("Choose a smaller numeric interval.")
    const span = n <= 2 ** 32 ? 2 ** 32 : 2 ** 53,
      limit = span - (span % n)
    for (;;) {
      const x =
        span === 2 ** 32 ? next() : (next() & 0x1fffff) * 2 ** 32 + next()
      if (x < limit) return x % n
    }
  }
}
function sample(total: number, count: number, rand: (n: number) => number) {
  if (count > total)
    throw new Error("There are fewer available values than requested.")
  const table = new Map<number, number>()
  return Array.from({ length: count }, (_, i) => {
    const j = i + rand(total - i),
      v = table.get(j) ?? j
    table.set(j, table.get(i) ?? i)
    return v
  })
}
const first =
    "Ada Alan Amara Amelia Aria Chen Diego Emma Fatima Grace Hannah Ivan John Kai Ken Kofi Liam Linus Lucia Margaret Maya Mira Nadia Noah Nora Omar Priya Radia Rosa Sam Tim Victor Wei Yuki Zara".split(
      " ",
    ),
  last =
    "Ahmed Ali Baker Berners Brooks Chen Cruz Davis Ford Garcia Hamilton Hopper Ito Jones Khan Kim Kowalski Lamarr Lee Liu Martin Nguyen Park Patel Reed Rivera Ross Sharma Silva Smith Tanaka Thomas Torvalds Wang Wilson Wu".split(
      " ",
    )
export function describeColor(hex: string) {
  const [r, g, b] = hex
      .slice(1)
      .match(/../g)!
      .map((s) => parseInt(s, 16)),
    [x, y, z] = [r, g, b].map((v) => v / 255),
    hi = Math.max(x, y, z),
    lo = Math.min(x, y, z),
    d = hi - lo,
    l = (hi + lo) / 2,
    h =
      d === 0
        ? 0
        : (hi === x
            ? (y - z) / d + (y < z ? 6 : 0)
            : hi === y
              ? (z - x) / d + 2
              : (x - y) / d + 4) * 60,
    s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  return {
    hex,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${Math.round(h) % 360}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
  }
}
export function randomDraw(id: string, o: Options, source = "") {
  const rand = rng(),
    n = Number(o.count)
  if (id === "random-number") {
    const a = Number(o.min),
      b = Number(o.max),
      dp = Number(o.decimals),
      factor = 10 ** dp,
      lo = Math.ceil(a * factor),
      hi = Math.floor(b * factor),
      total = hi - lo + 1
    if (
      !String(o.min).trim() ||
      !String(o.max).trim() ||
      !Number.isSafeInteger(lo) ||
      !Number.isSafeInteger(hi) ||
      !Number.isSafeInteger(total) ||
      total < 1
    )
      throw new Error(
        "Choose a valid range containing at least one value at this precision.",
      )
    const values = (
      o.distinct
        ? sample(total, n, rand)
        : Array.from({ length: n }, () => rand(total))
    ).map((x) => (lo + x) / factor)
    if (o.sort) values.sort((a, b) => a - b)
    return values.map((x) => x.toFixed(dp))
  }
  if (id === "random-color")
    return Array.from(
      { length: n },
      () => "#" + rand(0x1000000).toString(16).padStart(6, "0").toUpperCase(),
    )
  if (id === "random-name")
    return Array.from({ length: n }, () => {
      const a = first[rand(first.length)],
        b = last[rand(last.length)]
      return o.type === "First"
        ? a
        : o.type === "Last"
          ? b
          : o.type === "Username"
            ? a.toLowerCase() +
              "_" +
              b.slice(0, 4).toLowerCase() +
              (100 + rand(900))
            : a + " " + b
    })
  if (id === "random-picker") {
    const entries = source
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (!entries.length) throw new Error("Enter at least one entry.")
    return sample(
      entries.length,
      o.action === "Shuffle all" ? entries.length : n,
      rand,
    ).map((i) => entries[i])
  }
  if (o.action === "Flip a coin") return [rand(2) ? "HEADS" : "TAILS"]
  return Array.from({ length: n }, () =>
    String(1 + rand(Number(String(o.sides).slice(1)))),
  )
}
export const runDraw: Engine = (input, o, id) => {
  const list = randomDraw(id, o, String(input))
  return {
    value: list.join(id === "random-number" ? ", " : "\n"),
    filename: id + ".txt",
    mime: "text/plain",
    metrics: {
      Count: list.length,
      ...(id === "dice-roller" && o.action !== "Flip a coin"
        ? { Total: list.reduce((a, n) => a + Number(n), 0) }
        : {}),
    },
  }
}
