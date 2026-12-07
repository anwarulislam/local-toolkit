"use client"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowUpRight, Clock3, File, Star, X } from "lucide-react"
import { byId } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { recentAge, type RecentFile } from "@/core/library"
import { reopenFile } from "@/core/reopen"
import { useLibrary, dispatch } from "./use-library"
import { ToolIcon } from "./tool-icon"
import { Button } from "./ui/button"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  EmptyMedia,
} from "./ui/empty"
const suggested = [
  "screenshot-studio",
  "image-compress",
  "image-resize",
  "pdf-merge",
  "json-formatter",
  "word-counter",
]
export const fileSize = (n: number) =>
  n >= 1048576
    ? (n / 1048576).toFixed(1) + " MB"
    : n >= 1024
      ? (n / 1024).toFixed(1) + " KB"
      : n + " B"
export function FileBadge({ file }: { file: RecentFile }) {
  return file.thumbnail ? (
    <img className="recent-thumb" alt="" src={file.thumbnail} />
  ) : (
    <span className="recent-thumb" aria-hidden>
      <File />
    </span>
  )
}
export function LibrarySections({
  kind,
  compact = false,
}: {
  kind: "recent" | "favorites"
  compact?: boolean
}) {
  const l = useLibrary(),
    router = useRouter(),
    ids = l[kind].filter((id) => liveIds.includes(id)),
    fav = kind === "favorites",
    files = l.files.filter((f) => liveIds.includes(f.tool)),
    empty = !ids.length && (fav || !files.length)
  const tools = (list: string[], counts = false) => (
    <div className="library-rows">
      {list.map((id) => {
        const t = byId.get(id)!,
          v = l.visits[id]
        return (
          <Link key={id} href={"/tools/" + id + "/"}>
            <ToolIcon id={id} />
            <span>
              <strong>{t.name}</strong>
              <small>
                {counts && v
                  ? recentAge(v.at) + " · opened " + v.count + "×"
                  : t.summary}
              </small>
            </span>
            <ArrowUpRight />
          </Link>
        )
      })}
    </div>
  )
  return (
    <section className="personal-library">
      {compact ? (
        <header>
          <h2>{fav ? "Your tools" : "Recent files and tools"}</h2>
          <Link href={"/" + kind + "/"}>View all →</Link>
        </header>
      ) : (
        <header>
          <p>
            {fav
              ? "Star a tool to pin it here and to the top of search."
              : "Files and tools you’ve opened in this browser, newest first."}
          </p>
          {!fav && !empty && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => dispatch({ type: "clearRecent" })}
            >
              Clear history
            </Button>
          )}
        </header>
      )}
      {empty ? (
        <>
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {fav ? <Star /> : <Clock3 />}
              </EmptyMedia>
              <EmptyTitle role="heading" aria-level={2}>
                {fav ? "No favorites yet" : "Nothing here yet"}
              </EmptyTitle>
              <EmptyDescription>
                {fav
                  ? "Use the star beside a tool’s name to save it here."
                  : "Open a tool or choose a file to start your local history."}
              </EmptyDescription>
            </EmptyHeader>
            {!compact && (
              <EmptyContent>
                <Link href="/#directory">Browse tools →</Link>
              </EmptyContent>
            )}
          </Empty>
          {fav && !compact && (
            <>
              <h2>Try a tool</h2>
              {tools(suggested)}
            </>
          )}
        </>
      ) : fav ? (
        <>
          {tools(ids.slice(0, compact ? 6 : undefined))}
          {!compact && <Link href="/#directory">Browse all tools →</Link>}
        </>
      ) : (
        <>
          {!!files.length && (
            <>
              <h2>
                Files <small>{files.length}</small>
              </h2>
              <div className="recent-files">
                {files.slice(0, compact ? 3 : undefined).map((f) => (
                  <article key={f.key}>
                    <Button
                      variant="ghost"
                      className="h-auto justify-start whitespace-normal"
                      type="button"
                      onClick={() => void reopenFile(f, router.push)}
                    >
                      <FileBadge file={f} />
                      <span>
                        <strong>{f.name}</strong>
                        <small>
                          {fileSize(f.size)} · {recentAge(f.at)}
                        </small>
                        <small>
                          {byId.get(f.tool)?.name}
                          {f.saved ? " · Copy saved" : ""}
                        </small>
                      </span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={"Remove " + f.name + " from recent files"}
                      onClick={() =>
                        dispatch({ type: "removeFile", key: f.key })
                      }
                    >
                      <X />
                    </Button>
                  </article>
                ))}
              </div>
            </>
          )}
          {!!ids.length && (
            <>
              <h2>Tools you used</h2>
              {tools(ids.slice(0, compact ? 4 : undefined), true)}
            </>
          )}
        </>
      )}
    </section>
  )
}
