"use client"
import { HeaderLinks } from "./header-links"
import { OpenFilesButton } from "./drop"
import { ToolIcon } from "@/components/tool-icon"
import Link from "next/link"
import { openPanel } from "./shortcuts"
import { Workflow } from "lucide-react"
import { byId, collections } from "@/catalog"
import { LibraryActions } from "./library"
import { Button } from "./ui/button"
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
          data-related
          aria-keyshortcuts="Alt+r"
          title="Related tools (Alt+R)"
          aria-label="Related tools"
          onClick={() => openPanel("related")}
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
    </div>
  )
}
