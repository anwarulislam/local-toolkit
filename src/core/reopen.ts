import { pageHandoff } from "./handoff"
import { readCopy, copyKey } from "./recent-copies"
import type { RecentFile } from "./library"
let pending: { id: string; name: string } | undefined
export function consumeReopenHint(id: string) {
  const v = pending
  pending = undefined
  return v?.id === id ? v.name : ""
}
export async function reopenFile(
  entry: RecentFile,
  navigate: (path: string) => void,
) {
  const copy = entry.saved
    ? await readCopy(copyKey(entry)).catch(() => undefined)
    : undefined
  if (copy) {
    pending = undefined
    pageHandoff.put(entry.tool, [copy])
  } else pending = { id: entry.tool, name: entry.name }
  const path = "/tools/" + entry.tool + "/"
  if (location.pathname === path)
    window.dispatchEvent(new Event("local-toolkit-open-files"))
  else navigate(path)
}
