export type Option = string | number | boolean
export type Options = Record<string, Option>
export type Field =
  | {
      key: string
      label: string
      type: "select"
      choices: readonly string[]
      initial: string
    }
  | { key: string; label: string; type: "boolean"; initial: boolean }
  | {
      key: string
      label: string
      type: "number"
      min: number
      max: number
      step: number
      initial: number
    }
  | { key: string; label: string; type: "text"; initial: string }
export type Spec = {
  id: string
  input:
    | "text"
    | "file"
    | "optional-file"
    | "text-or-file"
    | "text-or-files"
    | "files"
    | "none"
  accept: string
  fields: Field[]
  sections?: { title: string; keys: string[] }[]
  browser?: boolean
  example?: string
  note?: string
}
export type BatchItem = {
  index: number
  name: string
  output?: string
  inputBytes?: number
  dimensions?: string
  bytes?: number
  error?: string
}
export type RunContext = {
  itemOptions?: readonly (Options | null)[]
  onItem?: (item: BatchItem) => void
  signal?: AbortSignal
}
export type Result = {
  items?: BatchItem[]
  value: string | Blob
  filename: string
  mime: string
  metrics?: Record<string, string | number>
}
export type Engine = (
  input: string | Blob | Blob[],
  options: Options,
  id: string,
  context?: RunContext,
) => Promise<Result> | Result
export const select = (
  key: string,
  label: string,
  choices: string[],
  initial = choices[0],
): Field => ({ key, label, type: "select", choices, initial })
export const toggle = (key: string, label: string, initial = false): Field => ({
  key,
  label,
  type: "boolean",
  initial,
})
export const numeric = (
  key: string,
  label: string,
  min: number,
  max: number,
  step: number,
  initial: number,
): Field => ({ key, label, type: "number", min, max, step, initial })
export function validate(fields: Field[], provided: Options): Options {
  const result: Options = {}
  for (const k of Object.keys(provided))
    if (!fields.some((f) => f.key === k))
      throw new Error("Unknown option: " + k)
  for (const f of fields) {
    const v = provided[f.key] ?? f.initial
    if (
      (f.type === "select" &&
        (typeof v !== "string" || !f.choices.includes(v))) ||
      (f.type === "number" &&
        (typeof v !== "number" ||
          !Number.isFinite(v) ||
          v < f.min ||
          v > f.max ||
          Math.abs((v - f.min) / f.step - Math.round((v - f.min) / f.step)) >
            1e-7)) ||
      (f.type === "boolean" && typeof v !== "boolean") ||
      (f.type === "text" && typeof v !== "string")
    )
      throw new Error("Invalid value for " + f.label)
    result[f.key] = v
  }
  return result
}
