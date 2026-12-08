"use client"
import { HeaderLinks } from "./header-links"
import { OpenFilesButton } from "./drop"
import { ToolIcon } from "@/components/tool-icon"
import Link from "next/link"
import { useState } from "react"
import { Workflow } from "lucide-react"
import { byId, collections } from "@/catalog"
import { liveIds } from "@/core/manifest"
import { LibraryActions } from "./library"
import { Button } from "./ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog"
export function BenchFrame({
  id,
  commands,
  rail,
  inspector,
  status,
  children,
  visual = false,
  connects = false,
}: {
  id: string
  commands?: React.ReactNode
  rail?: React.ReactNode
  inspector?: React.ReactNode
  status: string
  children: React.ReactNode
  connects?: boolean
  visual?: boolean
}) {
  const tool = byId.get(id)!,
    [related, setRelated] = useState(false),
    c = collections.find((v) => v.id === tool.owner)!
  return (
    <div className="bench" data-visual={visual}>
      <header className="bench-header">
        <Link
          className="bench-icon"
          href={"/" + c.id + "/"}
          aria-label={"Back to " + c.name}
        >
          <ToolIcon id={id} />
        </Link>
        <div className="bench-name">
          <Link href={"/" + c.id + "/"}>{c.name}</Link>
          <h1>{tool.name}</h1>
        </div>
        <LibraryActions id={id} compact />
        <Button
          size="icon-sm"
          variant="ghost"
          title="Related tools"
          aria-label="Related tools"
          onClick={() => setRelated(true)}
        >
          <Workflow />
        </Button>
        <div className="bench-commands">
          <span className="desktop-upload">
            <OpenFilesButton />
          </span>
          {commands}
        </div>
        <HeaderLinks />
        <Link className="local-pill" href="/privacy/">
          {connects ? "↗ Direct request" : "● Local"}
        </Link>
      </header>
      <div className="bench-body">
        {rail}
        <main
          id="main"
          tabIndex={-1}
          className={"bench-stage" + (visual ? " visual-stage" : "")}
        >
          {children}
        </main>
        {inspector}
      </div>
      <div className="bench-status" role="status">
        <span>●</span>
        <span>{status}</span>
        <small>
          {connects
            ? "Send connects to the URL you choose"
            : "Processed on this device"}
        </small>
      </div>
      <Dialog open={related} onOpenChange={setRelated}>
        <DialogContent>
          <DialogTitle>Related tools</DialogTitle>
          <DialogDescription>
            More available tools in {c.name}.
          </DialogDescription>
          <div className="grid gap-2">
            {c.ids
              .filter((v) => v !== id && liveIds.includes(v))
              .slice(0, 8)
              .map((v) => (
                <Link
                  key={v}
                  className="underline"
                  onClick={() => setRelated(false)}
                  href={"/tools/" + v + "/"}
                >
                  <span className="tool-inline">
                    <ToolIcon id={v} />
                    {byId.get(v)?.name}
                  </span>
                </Link>
              ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
