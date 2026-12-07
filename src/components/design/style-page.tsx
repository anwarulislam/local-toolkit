"use client"
import { useMemo, useState } from "react"
import { BenchFrame } from "../bench-frame"
import { Inspector } from "../inspector"
import { Amount, ColorPair } from "../codes/controls"
import { Button } from "../ui/button"
import { Checkbox } from "../ui/checkbox"
import { Input } from "../ui/input"
import { Field, FieldLabel, FieldSet, FieldLegend } from "../ui/field"
import { MenuSelect } from "../menu-select"
import { CopyButton } from "../copy-button"
import { Card } from "../ui/card"
import { describeTool, type Options } from "@/core"
import { styleCode } from "@/core/engines/style"
import { byId } from "@/catalog"
export function StylePage({ id }: { id: string }) {
  const spec = describeTool(id),
    defaults = useMemo(
      () => Object.fromEntries(spec.fields.map((f) => [f.key, f.initial])),
      [spec],
    ),
    [o, O] = useState<Options>(defaults),
    [open, P] = useState(true),
    name = byId.get(id)!.name,
    change = (k: string, v: string | number | boolean) =>
      O((p) => ({ ...p, [k]: v })),
    res = useMemo(() => {
      try {
        return { css: styleCode(id, o), error: "" }
      } catch (e) {
        return {
          css: "",
          error: e instanceof Error ? e.message : "Invalid options.",
        }
      }
    }, [id, o]),
    css = res.css,
    full = id === "neo-brutalism-generator" || id === "css-button-generator",
    target =
      id === "css-button-generator"
        ? "button"
        : id === "neo-brutalism-generator"
          ? "card"
          : "sample",
    scoped = full
      ? css.replace(/\.(card|button)(?=[: ])/g, ".style-preview .$1")
      : ".style-preview .sample {" + css + "}"
  return (
    <BenchFrame
      id={id}
      status={res.error || css.split("\n").length + " lines of CSS"}
      commands={
        <>
          <Button variant="outline" size="sm" onClick={() => O(defaults)}>
            Reset
          </Button>
          <CopyButton label="Copy CSS" text={css} />
        </>
      }
      inspector={
        <Inspector
          visual
          name={name}
          spec={spec}
          options={o}
          change={change}
          open={open}
          setOpen={P}
          wrapControls={() => (
            <FieldSet className="side-section">
              <FieldLegend>{name}</FieldLegend>
              {spec.fields.map((f) => {
                const v = o[f.key]
                if (f.type === "number")
                  return (
                    <Amount
                      key={f.key}
                      label={f.label}
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={Number(v)}
                      change={(n) => change(f.key, n)}
                      unit={
                        [
                          "alpha",
                          "borderAlpha",
                          "saturation",
                          "intensity",
                          "strength",
                          "randomness",
                        ].includes(f.key)
                          ? "%"
                          : ["grain", "detail", "seed", "layers"].includes(
                                f.key,
                              )
                            ? ""
                            : "px"
                      }
                    />
                  )
                if (f.key.endsWith("Color"))
                  return (
                    <ColorPair
                      key={f.key}
                      label={f.label}
                      value={String(v)}
                      change={(s) => change(f.key, s)}
                    />
                  )
                return (
                  <Field
                    key={f.key}
                    orientation={
                      f.type === "boolean" ? "horizontal" : "vertical"
                    }
                  >
                    <FieldLabel htmlFor={f.key}>{f.label}</FieldLabel>
                    {f.type === "select" ? (
                      <MenuSelect
                        id={f.key}
                        label={f.label}
                        value={String(v)}
                        options={f.choices}
                        change={(s) => change(f.key, s)}
                      />
                    ) : f.type === "boolean" ? (
                      <Checkbox
                        id={f.key}
                        checked={!!v}
                        onCheckedChange={(b) => change(f.key, !!b)}
                      />
                    ) : (
                      <Input
                        id={f.key}
                        value={String(v)}
                        onChange={(e) => change(f.key, e.target.value)}
                      />
                    )}
                  </Field>
                )
              })}
            </FieldSet>
          )}
        />
      }
    >
      <div className="design-layout">
        <div
          className="style-preview"
          data-family={id}
          style={
            id === "neumorphism-generator"
              ? { background: String(o.surfaceColor) }
              : undefined
          }
        >
          <style>{scoped}</style>
          {full ? (
            <Button className={target} variant="ghost">
              {id === "css-button-generator" ? o.label : "PREVIEW"}
            </Button>
          ) : (
            <div
              className={target}
              style={
                id === "text-shadow-generator"
                  ? { fontSize: Number(o.font) }
                  : undefined
              }
            >
              {id === "text-shadow-generator" ? (
                o.label
              ) : id === "glassmorphism-generator" ? (
                <>
                  <strong>Frosted card</strong>
                  <p>Content stays readable on busy backgrounds.</p>
                </>
              ) : id === "css-noise-generator" ? (
                "PREVIEW"
              ) : null}
            </div>
          )}
        </div>
        <Card className="design-code">
          {res.error ? (
            <p role="alert">{res.error}</p>
          ) : (
            <pre aria-label="CSS output">{css}</pre>
          )}
        </Card>
      </div>
    </BenchFrame>
  )
}
