import { parse, gamma } from "mathjs/number"
import type {
  MathNode,
  ConstantNode,
  SymbolNode,
  FunctionNode,
  OperatorNode,
  ParenthesisNode,
} from "mathjs"
import { unitData } from "./unit-data"
import type { Engine, Options, Result } from "../types"
export const physical: Record<string, number> = {
  pi: Math.PI,
  tau: Math.PI * 2,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  c: 299792458,
  g: 9.80665,
  h: 6.62607015e-34,
  NA: 6.02214076e23,
  k: 1.380649e-23,
}
const gcd = (a: number, b: number): number => {
    if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b))
      throw new Error("Use whole numbers for gcd and lcm.")
    while (b) {
      ;[a, b] = [b, a % b]
    }
    return Math.abs(a)
  },
  arr = (n: number, r: number, comb: boolean) => {
    if (
      !Number.isInteger(n) ||
      !Number.isInteger(r) ||
      n < 0 ||
      r < 0 ||
      r > n ||
      r > 1000
    )
      throw new Error("Invalid combination or permutation.")
    let v = 1
    for (let i = 1; i <= r; i++) v = (v * (n - i + 1)) / (comb ? i : 1)
    return v
  }
export function evaluateScalar(source: string, o: Options) {
  if (!source.trim() || source.length > 5000)
    throw new Error(
      "Enter a mathematical expression of up to 5,000 characters.",
    )
  const angle =
      o.angle === "RAD"
        ? 1
        : o.angle === "GRAD"
          ? Math.PI / 200
          : Math.PI / 180,
    constants = {
      ...physical,
      ans: Number(o.ans),
      Ans: Number(o.ans),
      ANS: Number(o.ans),
      M: Number(o.memory),
    },
    ops: Record<string, (...v: number[]) => number> = {
      add: (a, b) => a + b,
      subtract: (a, b) => a - b,
      multiply: (a, b) => a * b,
      divide: (a, b) => a / b,
      pow: Math.pow,
      unaryMinus: (a) => -a,
      unaryPlus: (a) => a,
      mod: (a, b) => a % b,
      factorial: (a) =>
        a >= 0 && Number.isInteger(a) && a <= 170 ? Number(gamma(a + 1)) : NaN,
    },
    f: Record<string, (...v: number[]) => number> = {
      sqrt: Math.sqrt,
      cbrt: Math.cbrt,
      root: (a, b) =>
        a < 0 && b % 2 === 1 ? -Math.pow(-a, 1 / b) : Math.pow(a, 1 / b),
      abs: Math.abs,
      ceil: Math.ceil,
      floor: Math.floor,
      ln: Math.log,
      log: (a, b = 10) => Math.log(a) / Math.log(b),
      logb: (a, b) => Math.log(a) / Math.log(b),
      log2: Math.log2,
      exp: Math.exp,
      round: (a, n = 0) => Math.round(a * 10 ** n) / 10 ** n,
      sign: Math.sign,
      gamma: (a) => Number(gamma(a)),
      gcd,
      lcm: (a, b) => (a && b ? Math.abs(a * b) / gcd(a, b) : 0),
      nCr: (a, b) => arr(a, b, true),
      nPr: (a, b) => arr(a, b, false),
      rand: () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296,
      ...Object.fromEntries(
        ["sin", "cos", "tan"].map((k) => [
          k,
          (a: number) => Math[k as "sin"](a * angle),
        ]),
      ),
      ...Object.fromEntries(
        ["asin", "acos", "atan"].map((k) => [
          k,
          (a: number) => Math[k as "asin"](a) / angle,
        ]),
      ),
      sinh: Math.sinh,
      cosh: Math.cosh,
      tanh: Math.tanh,
      asinh: Math.asinh,
      acosh: Math.acosh,
      atanh: Math.atanh,
      sec: (a) => 1 / Math.cos(a * angle),
      csc: (a) => 1 / Math.sin(a * angle),
      cot: (a) => 1 / Math.tan(a * angle),
      asec: (a) => Math.acos(1 / a) / angle,
      acsc: (a) => Math.asin(1 / a) / angle,
      acot: (a) => Math.atan2(1, a) / angle,
    }
  const s = source
    .replaceAll("×", "*")
    .replaceAll("÷", "/")
    .replaceAll("−", "-")
    .replaceAll("π", "pi")
    .replaceAll("τ", "tau")
    .replaceAll("φ", "phi")
    .replace(/\b(sin|cos|tan)⁻¹/g, "a$1")
    .replace(/([\d.]+)\s+(nCr|nPr)\s+([\d.]+)/g, "$2($1,$3)")
  let count = 0
  const walk = (n: MathNode): number => {
    if (++count > 1200) throw new Error("Expression is too complex.")
    if (n.type === "ConstantNode") return Number((n as ConstantNode).value)
    if (n.type === "ParenthesisNode")
      return walk((n as ParenthesisNode).content)
    if (n.type === "SymbolNode") {
      const name = (n as SymbolNode).name
      if (Object.hasOwn(constants, name))
        return constants[name as keyof typeof constants]
      if (name === "rand") return f.rand()
    }
    if (n.type === "OperatorNode") {
      const node = n as OperatorNode
      if (Object.hasOwn(ops, node.fn))
        return ops[node.fn](...node.args.map(walk))
    }
    if (n.type === "FunctionNode") {
      const node = n as FunctionNode
      if (
        node.fn.type === "SymbolNode" &&
        Object.hasOwn(f, (node.fn as SymbolNode).name)
      )
        return f[(node.fn as SymbolNode).name](...node.args.map(walk))
    }
    throw new Error("Unsupported mathematical operation.")
  }
  const result = walk(parse(s))
  if (!Number.isFinite(result))
    throw new Error("Result is outside the real, finite number range.")
  return result
}
export const runScience: Engine = (input, o, id): Result => {
  if (id === "unit-converter") {
    const v = Number(String(input).replaceAll(",", "")),
      rows = unitData[String(o.category)],
      from = rows.find((x) => x[0] === o.from),
      to = rows.find((x) => x[0] === o.to)
    if (!String(input).trim() || !Number.isFinite(v) || !from || !to)
      throw new Error("Choose a number and units from the same category.")
    const offset = (k: string) =>
        o.category === "Temperature"
          ? k === "c"
            ? 273.15
            : k === "f"
              ? 255.3722222222222
              : 0
          : 0,
      base = v * from[2] + offset(from[0]),
      convert = (u: typeof from) => (base - offset(u[0])) / u[2]
    const out = convert(to)
    return {
      value: String(+out.toPrecision(12)),
      filename: "conversion.txt",
      mime: "text/plain",
      metrics: {
        equivalents: JSON.stringify(
          rows.map((u) => [u[1], +convert(u).toPrecision(12)]),
        ),
        status: v + " " + from[0] + " = " + +out.toPrecision(10) + " " + to[0],
      },
    }
  }
  const result = evaluateScalar(String(input), o),
    n = Number(o.precision),
    exp = result ? Math.floor(Math.log10(Math.abs(result)) / 3) * 3 : 0,
    value =
      o.display === "Fix"
        ? result.toFixed(n)
        : o.display === "Sci"
          ? result.toExponential(n)
          : o.display === "Eng"
            ? (result / 10 ** exp).toFixed(n) + "e" + exp
            : String(+result.toPrecision(15))
  return {
    value,
    filename: "result.txt",
    mime: "text/plain",
    metrics: { number: result, status: "= " + value },
  }
}
