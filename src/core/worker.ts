import { runTool, type Options } from "./index"
self.onmessage = async ({
  data,
}: {
  data: {
    id: string
    input: string | Blob | Blob[]
    options: Options
    itemOptions?: Options[]
  }
}) => {
  try {
    self.postMessage({
      ok: true,
      result: await runTool(data.id, data.input, data.options, {
        itemOptions: data.itemOptions,
        onItem: (item) => self.postMessage({ item }),
      }),
    })
  } catch (e) {
    self.postMessage({
      ok: false,
      error: e instanceof Error ? e.message : "Processing failed",
    })
  }
}
