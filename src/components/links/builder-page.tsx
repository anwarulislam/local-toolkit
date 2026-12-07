"use client"
import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { describeTool } from "@/core"
import { buildQuery, buildUtm, type Pair } from "@/core/engines/url-tools"
import { utmFields } from "@/core/engines/url-tools-specs"
import { BenchFrame } from "../bench-frame"
import { Field, FieldLabel } from "../ui/field"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import { Input } from "../ui/input"
import { Card } from "../ui/card"
import { Alert, AlertDescription } from "../ui/alert"
import { CopyButton } from "../copy-button"
import { useTextSource } from "../editors/use-text-source"
export function LinkBuilderPage({ id }: { id: string }) {
  const utm = id === "utm-builder",
    spec = describeTool(id),
    [s, S] = useState(spec.example || ""),
    [pairs, P] = useState<Pair[]>([
      ["q", "local first tools"],
      ["page", "2"],
    ]),
    [plus, A] = useState(false),
    [fields, F] = useState(
      Object.fromEntries(utmFields.map(([k, , , v]) => [k, v])),
    ),
    file = useTextSource(id, S)
  let value = "",
    count = 0,
    error = ""
  try {
    if (utm) value = buildUtm(s, fields)
    else {
      const q = buildQuery(s, pairs, plus)
      value = q.value
      count = q.count
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Invalid URL."
  }
  return (
    <BenchFrame
      id={id}
      status={error || (utm ? "UTM link ready" : count + " parameters")}
    >
      <div className="link-grid">
        <Card className="link-card link-wide">
          <Field>
            <FieldLabel htmlFor="builder-base">
              {utm ? "Website URL" : "Base URL (optional)"}
            </FieldLabel>
            <Input
              id="builder-base"
              value={s}
              onChange={(e) => {
                file.cancel()
                S(e.target.value)
              }}
            />
            {file.notice && <small>{file.notice}</small>}
          </Field>
          {utm ? (
            <div className="stamp-fields">
              {utmFields.map(([k, label, hint]) => (
                <Field key={k}>
                  <FieldLabel htmlFor={"utm-" + k}>{label}</FieldLabel>
                  <Input
                    id={"utm-" + k}
                    value={fields[k]}
                    onChange={(e) => F((p) => ({ ...p, [k]: e.target.value }))}
                  />
                  {hint && <small>{hint}</small>}
                </Field>
              ))}
            </div>
          ) : (
            <>
              {pairs.map((pair, i) => (
                <div key={i} className="query-pair">
                  {pair.map((v, j) => (
                    <Input
                      key={j}
                      aria-label={(j ? "Value " : "Key ") + (i + 1)}
                      placeholder={j ? "value" : "key"}
                      value={v}
                      onChange={(e) =>
                        P((p) =>
                          p.map((entry, k) =>
                            k === i
                              ? j
                                ? [entry[0], e.target.value]
                                : [e.target.value, entry[1]]
                              : entry,
                          ),
                        )
                      }
                    />
                  ))}
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={"Remove parameter " + (i + 1)}
                    onClick={() => P((p) => p.filter((_, j) => j !== i))}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <div className="link-actions">
                <Button
                  variant="outline"
                  disabled={pairs.length >= 2000}
                  onClick={() => P((p) => [...p, ["", ""]])}
                >
                  <Plus /> Add parameter
                </Button>
                <Field orientation="horizontal">
                  <Checkbox
                    id="plusSpaces"
                    checked={plus}
                    onCheckedChange={(v) => A(v === true)}
                  />
                  <FieldLabel htmlFor="plusSpaces">
                    Encode spaces as +
                  </FieldLabel>
                </Field>
              </div>
            </>
          )}
        </Card>
        {error ? (
          <Alert className="link-wide">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : (
          <Card className="link-card link-output link-wide">
            <strong>{utm ? "Tracked link" : "Result"}</strong>
            <output>{value}</output>
            <CopyButton text={value} label="Copy" />
          </Card>
        )}
      </div>
    </BenchFrame>
  )
}
