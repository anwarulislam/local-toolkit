import { describeTool, liveIds, runTool, type Options } from "../src/core"
import { parseArgs } from "node:util"
async function main() {
  const {
    values,
    positionals: [id],
  } = parseArgs({
    args: Bun.argv.slice(2),
    allowPositionals: true,
    options: {
      list: { type: "boolean" },
      describe: { type: "boolean" },
      input: { type: "string", multiple: true },
      text: { type: "string" },
      options: { type: "string" },
      output: { type: "string" },
    },
  })
  if (values.list) {
    console.log(liveIds.join("\n"))
    return
  }
  if (!id) throw new Error("Use bun run tool --list, or supply a tool ID.")
  const spec = describeTool(id)
  if (values.describe) {
    console.log(JSON.stringify(spec, null, 2))
    return
  }
  const files = (values.input ?? []).map(
    (path) => new File([Bun.file(path)], path.split(/[\\/]/).at(-1)!),
  )
  const file = values.input?.[0] ? Bun.file(values.input[0]) : null
  if (values.input)
    for (const path of values.input)
      if (!(await Bun.file(path).exists()))
        throw new Error("Missing file: " + path)
  if (
    spec.input !== "files" &&
    spec.input !== "text-or-files" &&
    files.length > 1
  )
    throw new Error("This tool expects one input.")
  if (file && !(await file.exists()))
    throw new Error("Input file does not exist.")
  if (file && values.text !== undefined)
    throw new Error("Choose either --input or --text.")
  const input =
    spec.input === "text-or-files"
      ? files.length
        ? files
        : (values.text ?? (await Bun.stdin.text()))
      : spec.input === "text-or-file"
        ? (files[0] ?? values.text ?? (await Bun.stdin.text()))
        : spec.input === "optional-file"
          ? (file ?? "")
          : spec.input === "none"
            ? ""
            : spec.input === "files"
              ? files
              : spec.input === "file"
                ? (file ?? new Blob([await Bun.stdin.arrayBuffer()]))
                : (values.text ?? (await (file ?? Bun.stdin).text()))
  const options = JSON.parse(values.options ?? "{}") as Options
  const result = spec.browser
    ? await (await import("./browser-tool")).runInChromium(id, input, options)
    : await runTool(id, input, options)
  if (values.output) await Bun.write(values.output, result.value)
  else if (typeof result.value === "string")
    process.stdout.write(result.value + "\n")
  else throw new Error("Specify --output for binary data.")
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
