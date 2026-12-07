"use client"
import { useState } from "react"
import type { GridProps } from "./grid-types"
import {
  convertTypes,
  gridDelims,
  filterOps,
} from "@/core/engines/data-grid-specs"
import { ToolInput } from "../editors/tool-form"
import { Segments } from "../editors/codec-workspace"
import { CleanCheck } from "../editors/cleaner-page"
import { Button } from "../ui/button"
import { MenuSelect } from "../menu-select"
export function GridInspector({
  d,
  o,
  update,
  index,
  action,
  download,
}: { download: () => void } & GridProps) {
  const [find, F] = useState(""),
    [replace, R] = useState(""),
    [rx, X] = useState(false),
    [cas, C] = useState(false),
    [whole, W] = useState(false),
    [scope, G] = useState("All columns"),
    [name, N] = useState(""),
    [fill, V] = useState(""),
    [split, S] = useState(","),
    [to, T] = useState("Number"),
    [other, B] = useState("0"),
    [join, J] = useState(" "),
    [op, P] = useState("contains"),
    [filter, Y] = useState(""),
    [merge, Z] = useState(false),
    [parsing, A] = useState(false),
    col = d.cols[index],
    filters = JSON.parse(String(o.filters)) as {
      column: number
      op: string
      value: string
    }[]
  return (
    <aside aria-label="Dataset options" className="bench-inspector data-side">
      {col && (
        <>
          <h2>{col}</h2>
          <dl>
            {Object.entries(d.stats[index])
              .filter(([k]) =>
                [
                  "missing",
                  "unique",
                  "min",
                  "max",
                  "mean",
                  "shortest",
                  "longest",
                ].includes(k),
              )
              .map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{String(v)}</dd>
                </div>
              ))}
          </dl>
          <h2>Filter this column</h2>
          <MenuSelect
            label="Filter condition"
            options={filterOps}
            value={op}
            change={P}
          />
          <ToolInput label="Filter value" value={filter} change={Y} />
          <Button
            variant="outline"
            onClick={() =>
              update(
                "filters",
                JSON.stringify([
                  ...filters,
                  { column: index, op, value: filter },
                ]),
              )
            }
          >
            Add filter
          </Button>
        </>
      )}
      {filters.map((v, i) => (
        <Button
          key={i}
          size="sm"
          variant="outline"
          onClick={() =>
            update("filters", JSON.stringify(filters.filter((_, j) => i !== j)))
          }
        >
          Remove {d.cols[v.column]} {v.op} {v.value}
        </Button>
      ))}
      <h2>Clean dataset</h2>
      <div className="grid grid-cols-2 gap-1">
        {[
          ["trim", "Trim spaces"],
          ["dedupe", "Dedupe"],
          ["emptyRows", "Empty rows"],
          ["emptyCols", "Empty columns"],
        ].map(([kind, label]) => (
          <Button
            key={kind}
            size="sm"
            variant="outline"
            onClick={() => action({ kind })}
          >
            {label}
          </Button>
        ))}
      </div>
      <h2>Find &amp; replace</h2>
      <ToolInput label="Find" value={find} change={F} />
      <ToolInput label="Replace with" value={replace} change={R} />
      <Segments
        label="Search scope"
        choices={["All columns", "Selected column"]}
        value={scope}
        change={G}
      />
      {[
        ["Regex", rx, X],
        ["Match case", cas, C],
        ["Whole cell", whole, W],
      ].map(([label, val, fn]) => (
        <CleanCheck
          key={String(label)}
          label={String(label)}
          v={!!val}
          set={fn as (v: boolean) => void}
        />
      ))}
      <Button
        variant="outline"
        disabled={!find || (scope !== "All columns" && !col)}
        onClick={() =>
          action({
            kind: "replace",
            find,
            value: replace,
            regex: rx,
            matchCase: cas,
            whole,
            column: scope === "All columns" ? -1 : index,
          })
        }
      >
        Replace all
      </Button>
      <h2>Column {col && "· " + col}</h2>
      {col ? (
        <>
          <ToolInput label="Column name" value={name} change={N} />
          <Button
            variant="outline"
            disabled={!name}
            onClick={() =>
              action({ kind: "rename", column: index, value: name })
            }
          >
            Rename
          </Button>
          <div className="flex flex-wrap gap-1">
            {["UPPER", "lower", "Title"].map((k) => (
              <Button
                key={k}
                size="sm"
                variant="outline"
                onClick={() => action({ kind: k.toLowerCase(), column: index })}
              >
                {k}
              </Button>
            ))}
          </div>
          <MenuSelect
            label="Convert to type"
            options={convertTypes}
            value={to}
            change={T}
          />
          <Button
            variant="outline"
            onClick={() =>
              action({ kind: "convert", column: index, value: to })
            }
          >
            Convert
          </Button>
          <ToolInput label="Fill missing with" value={fill} change={V} />
          <Button
            variant="outline"
            onClick={() => action({ kind: "fill", column: index, value: fill })}
          >
            Fill
          </Button>
          <ToolInput label="Split delimiter" value={split} change={S} />
          <Button
            variant="outline"
            onClick={() =>
              action({ kind: "split", column: index, value: split })
            }
          >
            Split column
          </Button>
          <Button
            variant="outline"
            disabled={d.cols.length < 2}
            onClick={() => action({ kind: "delete", column: index })}
          >
            Delete column
          </Button>
        </>
      ) : (
        <small>Select a column header to edit that column.</small>
      )}
      <Button aria-expanded={merge} variant="outline" onClick={() => Z(!merge)}>
        Merge columns
      </Button>
      {merge && (
        <>
          <small>Select the first column in the table.</small>
          <MenuSelect
            label="Second column"
            value={other}
            options={d.cols.map((v, i) => ({ value: String(i), label: v }))}
            change={B}
          />
          <ToolInput label="Join with" value={join} change={J} />
          <Button
            disabled={index < 0 || index === +other}
            onClick={() =>
              action({
                kind: "merge",
                column: index,
                other: +other,
                value: join,
              })
            }
          >
            Merge
          </Button>
        </>
      )}
      <h2>Export</h2>
      <Segments
        label="Export format"
        choices={["CSV", "TSV", "JSON"]}
        value={String(o.format)}
        change={(v) => update("format", v)}
      />
      <CleanCheck
        label="Only rows matching search & filters"
        v={!!o.filtered}
        set={(v) => update("filtered", v)}
      />
      <Button onClick={download}>Download {String(o.format)}</Button>
      <Button
        variant="ghost"
        aria-expanded={parsing}
        onClick={() => A(!parsing)}
      >
        Parsing
      </Button>
      {parsing && (
        <>
          <MenuSelect
            label="Delimiter"
            options={Object.keys(gridDelims)}
            value={String(o.delimiter)}
            change={(v) => update("delimiter", v)}
          />
          <CleanCheck
            label="First row contains headers"
            v={!!o.header}
            set={(v) => update("header", v)}
          />
        </>
      )}
    </aside>
  )
}
