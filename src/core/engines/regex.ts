import { matchText } from "./regex-calc"
import type { Engine, Result } from "../types"
export const runRegex: Engine = (s, o, id, context) =>
  new Promise<Result>((resolve, reject) => {
    const signal = context?.signal
    signal?.throwIfAborted()
    const url = URL.createObjectURL(
      new Blob(
        [
          "const matchText=(",
          matchText.toString(),
          ");self.onmessage=({data})=>{try{self.postMessage({result:matchText(data.id,data.s,data.o)})}catch(error){self.postMessage({error:String(error.message||error)})}}",
        ],
        { type: "text/javascript" },
      ),
    )
    let w: Worker
    try {
      w = new Worker(url)
    } catch (e) {
      URL.revokeObjectURL(url)
      throw e
    }
    const finish = () => {
      clearTimeout(timer)
      signal?.removeEventListener("abort", abort)
      w.terminate()
      URL.revokeObjectURL(url)
    }
    const abort = () => {
      finish()
      reject(signal?.reason ?? new Error("Canceled"))
    }
    const timer = setTimeout(() => {
      finish()
      reject(
        new Error("Pattern took too long. Simplify it or shorten the text."),
      )
    }, 1800)
    signal?.addEventListener("abort", abort, { once: true })
    w.onmessage = ({ data }) => {
      finish()
      if (data.error) reject(new Error(data.error))
      else resolve(data.result)
    }
    w.onerror = () => {
      finish()
      reject(new Error("Could not start the pattern worker."))
    }
    w.postMessage({ s, o, id })
  })
