import { useEffect, useState } from "react"
import type { Options } from "@/core"
import type { Conversion } from "@/core/conversion-worker"
import { decodeAudio } from "@/core/engines/pcm"
import { convertedName } from "@/core/engines/audio-fx-specs"
import { useLocalFiles } from "../use-local-images"
import { downloadResult } from "../pdf/use-document"

type Job = Conversion | { error: string }
export function useConversions(id: string, initial: Options) {
  const local = useLocalFiles(id, false, "audio/,video/")
  const [options, setOptions] = useState(initial)
  const [jobs, setJobs] = useState(new Map<File, Job>())
  const next = local.files.find((file) => !jobs.has(file))
  // Process one file at a time. Only the encoded blob and small previews survive each worker.
  useEffect(() => {
    if (!next) return
    let active = true,
      worker: Worker | undefined
    const finish = (job: Job) => {
      if (active) setJobs((prev) => new Map(prev).set(next, job))
    }
    const timer = setTimeout(async () => {
      try {
        const pcm = await decodeAudio(next)
        if (!active) return
        worker = new Worker(
          new URL("../../core/conversion-worker.ts", import.meta.url),
        )
        worker.onmessage = ({ data }) => finish(data)
        worker.onerror = () =>
          finish({ error: "Could not start the audio encoder." })
        worker.postMessage(
          { pcm, options },
          pcm.channels.map((c) => c.buffer),
        )
      } catch (error) {
        finish({
          error:
            error instanceof Error
              ? error.message
              : "Could not read this file.",
        })
      }
    }, 100)
    return () => {
      active = false
      clearTimeout(timer)
      worker?.terminate()
    }
  }, [next, options])
  const ready = local.files.flatMap((file) => {
    const job = jobs.get(file)
    return job && "blob" in job
      ? [{ name: convertedName(file.name, options), blob: job.blob }]
      : []
  })
  return {
    ...local,
    options,
    jobs,
    next,
    ready,
    change: (patch: Options) => {
      setOptions({ ...options, ...patch })
      setJobs(new Map())
    },
    clear: () => {
      local.clear()
      setJobs(new Map())
    },
    remove: (i: number) => {
      const remaining = new Map(jobs)
      remaining.delete(local.files[i])
      setJobs(remaining)
      local.remove(i)
    },
  }
}

export async function downloadBatch(files: { name: string; blob: Blob }[]) {
  const { ZipWriter, BlobReader, BlobWriter } = await import("@zip.js/zip.js")
  const zip = new ZipWriter(new BlobWriter("application/zip"), {
    useWebWorkers: false,
  })
  const names = new Set<string>()
  for (const { blob, name } of files) {
    const safe = name.replace(/[\\/]/g, "_")
    let entry = safe
    for (let n = 2; names.has(entry.toLowerCase()); n++)
      entry = safe.replace(/\.[^.]+$/, (ext) => " (" + n + ")" + ext)
    names.add(entry.toLowerCase())
    await zip.add(entry, new BlobReader(blob), { level: 0 })
  }
  downloadResult(await zip.close(), "application/zip", "converted-audio.zip")
}
