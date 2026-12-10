"use client"
import { useMemo, useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Button } from "../ui/button"
import { ChoiceRow } from "../inspector"
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableCell,
  TableRow,
} from "../ui/table"
import { folderReport } from "@/core/engines/folder"
import { folderViews } from "@/core/engines/folder-specs"
import { useLocalFiles } from "../use-local-images"
import { FolderPicker } from "./folder-picker"
export function displayBytes(n: number) {
  const i = n ? Math.min(4, Math.floor(Math.log(n) / Math.log(1024))) : 0
  return (
    Number((n / 1024 ** i).toFixed(1)) + " " + ["B", "KB", "MB", "GB", "TB"][i]
  )
}
export function FolderOverview({ id }: { id: string }) {
  const local = useLocalFiles(id, false, "", true),
    [view, setView] = useState(
      id === "folder-inspector" ? "By type" : "Largest files",
    ),
    report = useMemo(
      () => folderReport(local.files, view),
      [local.files, view],
    ),
    grouped = view !== "Largest files"
  return (
    <BenchFrame
      id={id}
      status={
        report.count
          ? `${report.count} files · ${displayBytes(report.total)}`
          : local.hint || "Drop files or a folder"
      }
      commands={
        report.count > 0 && (
          <Button variant="outline" onClick={local.clear}>
            Clear
          </Button>
        )
      }
    >
      <div className="tool-stage">
        {!report.count ? (
          <FolderPicker
            title="Drop a folder"
            description="Measure files and see which types and folders use the most space."
            onFiles={local.add}
          />
        ) : (
          <>
            <dl className="panel grid gap-4 sm:grid-cols-3">
              {[
                ["Total size", displayBytes(report.total)],
                ["Files", report.count],
                [
                  "Largest file",
                  displayBytes(report.largest.bytes) +
                    " · " +
                    report.largest.name,
                ],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <ChoiceRow
              label="View"
              values={folderViews}
              value={view}
              set={setView}
            />
            <section className="panel">
              <h2>{view}</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      {grouped
                        ? view === "By type"
                          ? "Type"
                          : "Folder"
                        : "File"}
                    </TableHead>
                    {grouped && <TableHead>Files</TableHead>}
                    <TableHead>Size</TableHead>
                    <TableHead>Share</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.rows.map((r, i) => (
                    <TableRow key={i}>
                      <TableCell>{r.name}</TableCell>
                      {grouped && <TableCell>{r.files}</TableCell>}
                      <TableCell>{displayBytes(r.bytes)}</TableCell>
                      <TableCell>
                        {(report.total
                          ? (r.bytes / report.total) * 100
                          : 0
                        ).toFixed(1)}
                        %
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
          </>
        )}
      </div>
    </BenchFrame>
  )
}
