"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { FileDown, Plus, Printer, RotateCcw, Trash2 } from "lucide-react"
import { BenchFrame } from "../bench-frame"
import { Inspector } from "../inspector"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { Alert, AlertDescription } from "../ui/alert"
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card"
import {
  AlertDialog,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "../ui/alert-dialog"
import { DocumentSettings } from "./document-settings"
import { documentHtml } from "@/core/engines/business-layout"
import {
  initialDocument,
  readDocument,
  summarize,
  type BusinessDoc,
  type Line,
} from "@/core/engines/business-model"
import { documents } from "@/core/engines/business-specs"
import { describeTool, runTool } from "@/core"
import { pageHandoff } from "@/core/handoff"
import { downloadResult } from "../pdf/use-document"
export function BusinessPage({ id }: { id: string }) {
  const [d, set] = useState<BusinessDoc | null>(null),
    [open, setOpen] = useState(false),
    [ask, setAsk] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [storage, setStorage] = useState(true),
    frame = useRef<HTMLIFrameElement>(null),
    key = "local-toolkit:business:" + id,
    packing = id === "packing-slip",
    expense = id === "expense-report"
  const counter = useRef(0),
    rowKeys = useRef<number[]>([])
  useEffect(() => {
    let next = initialDocument(id)
    try {
      const raw = localStorage.getItem(key)
      if (raw) next = readDocument(id, raw)
    } catch {
      setStorage(false)
    }
    rowKeys.current = next.items.map(() => ++counter.current)
    set(next)
    setOpen(!matchMedia("(max-width:760px)").matches)
    let active = true
    const take = async () => {
      const [file] = pageHandoff.take(id)
      if (!file) return
      try {
        if (file.size > 8000000) throw new Error("Document exceeds 8 MB.")
        const doc = readDocument(id, await file.text())
        summarize(id, doc)
        if (active) {
          rowKeys.current = doc.items.map(() => ++counter.current)
          set(doc)
          setError("")
        }
      } catch (e) {
        if (active)
          setError(e instanceof Error ? e.message : "Invalid document.")
      }
    }
    const onOpen = () => void take()
    const frame = requestAnimationFrame(onOpen)
    window.addEventListener("local-toolkit-open-files", onOpen)
    return () => {
      active = false
      cancelAnimationFrame(frame)
      window.removeEventListener("local-toolkit-open-files", onOpen)
    }
  }, [id, key])
  useEffect(() => {
    if (!d) return
    try {
      localStorage.setItem(key, JSON.stringify(d))
      setStorage(true)
    } catch {
      setStorage(false)
    }
  }, [key, d])
  const view = useMemo(() => {
    if (!d) return null
    try {
      return { s: summarize(id, d), html: documentHtml(id, d) }
    } catch (e) {
      return { issue: e instanceof Error ? e.message : String(e) }
    }
  }, [id, d])
  const changeItem = (n: number, k: keyof Line, v: string) =>
    set(
      (doc) =>
        doc && {
          ...doc,
          items: doc.items.map((item, i) =>
            i === n ? { ...item, [k]: v } : item,
          ),
        },
    )
  async function save() {
    if (!d) return
    setBusy(true)
    setError("")
    try {
      const r = await runTool(id, JSON.stringify(d))
      downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not export the document.",
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        error ||
        view?.issue ||
        (view?.s
          ? view.s.status +
            (storage
              ? " · saved in this browser"
              : " · browser storage unavailable")
          : "Loading document…")
      }
      commands={
        <>
          <Button size="sm" variant="ghost" onClick={() => setAsk(true)}>
            <RotateCcw />
            New
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={!view?.html}
            onClick={() => frame.current?.contentWindow?.print()}
          >
            <Printer />
            Print
          </Button>
          <Button
            size="sm"
            disabled={busy || !view?.html}
            onClick={() => void save()}
          >
            <FileDown />
            {busy ? "Saving…" : "PDF"}
          </Button>
        </>
      }
      inspector={
        d && (
          <Inspector
            name={documents[id].title}
            spec={describeTool(id)}
            options={{}}
            change={() => {}}
            open={open}
            setOpen={setOpen}
            visual
            wrapControls={() => (
              <DocumentSettings
                id={id}
                doc={d}
                change={(k, v) => set({ ...d, [k]: v })}
              />
            )}
          />
        )
      }
    >
      {d && (
        <div className="business-board">
          <Card className="doc-lines">
            <CardHeader>
              <CardTitle>Line items</CardTitle>
              <Label htmlFor="qty-heading">Quantity column</Label>
              <Input
                id="qty-heading"
                value={d.quantityLabel}
                onChange={(e) => set({ ...d, quantityLabel: e.target.value })}
              />
            </CardHeader>
            <CardContent>
              {d.items.map((item, i) => (
                <div
                  className="doc-line"
                  data-packing={packing}
                  data-expense={expense}
                  key={rowKeys.current[i]}
                >
                  {expense && (
                    <Input
                      type="date"
                      aria-label={"Item " + (i + 1) + " date"}
                      value={item.date}
                      onChange={(e) => changeItem(i, "date", e.target.value)}
                    />
                  )}
                  <Input
                    aria-label={"Item " + (i + 1) + " description"}
                    value={item.description}
                    onChange={(e) =>
                      changeItem(i, "description", e.target.value)
                    }
                  />
                  <Input
                    type="number"
                    step="any"
                    aria-label={
                      "Item " + (i + 1) + " " + (d.quantityLabel || "Qty")
                    }
                    value={item.quantity}
                    onChange={(e) => changeItem(i, "quantity", e.target.value)}
                  />
                  {!packing && (
                    <Input
                      type="number"
                      step="any"
                      aria-label={"Item " + (i + 1) + " price"}
                      value={item.price}
                      onChange={(e) => changeItem(i, "price", e.target.value)}
                    />
                  )}
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={"Remove item " + (i + 1)}
                    onClick={() => {
                      rowKeys.current.splice(i, 1)
                      set({ ...d, items: d.items.filter((_, n) => n !== i) })
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                disabled={d.items.length >= 1000}
                onClick={() => {
                  rowKeys.current.push(++counter.current)
                  set({
                    ...d,
                    items: [
                      ...d.items,
                      {
                        description: "",
                        quantity: "1",
                        price: "0",
                        date: d.date,
                      },
                    ],
                  })
                }}
              >
                <Plus />
                Add item
              </Button>
              {view?.s && (
                <dl className="doc-totals">
                  {view.s.totals.map(([k, v], i) => (
                    <div key={i}>
                      <dt>{k.replace(/ \([^)]+%\)$/, "")}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {(view?.issue || error) && (
                <Alert>
                  <AlertDescription>{view?.issue || error}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
          <Card className="doc-preview">
            <CardHeader>
              <CardTitle>Preview</CardTitle>
            </CardHeader>
            {view?.html && (
              <iframe
                ref={frame}
                sandbox="allow-same-origin allow-modals"
                title={documents[id].title + " preview"}
                srcDoc={view.html}
              />
            )}
          </Card>
        </div>
      )}
      <AlertDialog open={ask} onOpenChange={setAsk}>
        <AlertDialogContent>
          <AlertDialogTitle>Start a new document?</AlertDialogTitle>
          <AlertDialogDescription>
            The current document will be replaced with the example for this
            tool.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const doc = initialDocument(id)
                rowKeys.current = doc.items.map(() => ++counter.current)
                set(doc)
                setError("")
                setAsk(false)
              }}
            >
              New document
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </BenchFrame>
  )
}
