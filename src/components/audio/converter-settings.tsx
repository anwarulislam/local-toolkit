import { RotateCcw, SlidersHorizontal } from "lucide-react"
import { describeTool, type Options } from "@/core"
import {
  audioEffects,
  bitrates,
  depths,
  formats,
  layouts,
  lossyRates,
  rates,
} from "@/core/engines/audio-fx-specs"
import { ToolControl } from "../editors/tool-form"
import { ChoiceRow } from "../inspector"
import { MenuSelect } from "../menu-select"
import { Button } from "../ui/button"

const descriptions: Record<string, string> = {
  WAV: "Uncompressed PCM for editing and production.",
  MP3: "Compact files for sharing and everyday playback.",
  FLAC: "Lossless compression for smaller archives.",
  M4A: "AAC audio for phones and music libraries.",
  OGG: "Vorbis audio with variable bitrate.",
}
const effectKeys = [
  ["speed"],
  ["tempo"],
  ["pitch"],
  [],
  ["peak"],
  ["floor", "pause", "edges"],
  ["channels"],
  [],
]
const availableRates = (format: string) =>
  format === "WAV" || format === "FLAC" ? rates : lossyRates

export function ConverterSettings({
  id,
  options: o,
  change,
  initial,
}: {
  id: string
  options: Options
  change: (patch: Options) => void
  initial: Options
}) {
  const format = String(o.format),
    effect = audioEffects.indexOf(String(o.effect))
  const control = (key: string) => (
    <ToolControl
      key={key}
      f={describeTool(id).fields.find((f) => f.key === key)!}
      v={o[key]}
      change={(value) => change({ [key]: value })}
    />
  )
  return (
    <section className="flex min-w-0 flex-col justify-center gap-4 rounded-2xl border bg-card p-4 text-sm sm:p-5">
      <header className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <SlidersHorizontal className="size-4" />
          Output settings
        </h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => change(initial)}
          disabled={Object.keys(o).every((k) => o[k] === initial[k])}
        >
          <RotateCcw />
          Reset
        </Button>
      </header>
      <div className="space-y-2">
        <div
          aria-label="Output format"
          role="group"
          className="grid grid-cols-5 gap-1 rounded-xl bg-muted p-1"
        >
          {formats.map((name) => (
            <Button
              key={name}
              aria-pressed={format === name}
              variant={format === name ? "default" : "ghost"}
              className="px-0 text-xs font-semibold"
              onClick={() => {
                if (name !== format)
                  change({
                    format: name,
                    rate: availableRates(name).includes(String(o.rate))
                      ? o.rate
                      : "Original",
                  })
              }}
            >
              {name}
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{descriptions[format]}</p>
      </div>
      {format === "WAV" ? (
        <ChoiceRow
          label="WAV bit depth"
          value={String(o.depth)}
          values={depths}
          set={(depth) => change({ depth })}
        />
      ) : format === "OGG" ? (
        control("quality")
      ) : format === "MP3" || format === "M4A" ? (
        <ChoiceRow
          label="Bitrate (kbps)"
          value={String(o.bitrate)}
          values={bitrates}
          set={(bitrate) => change({ bitrate })}
        />
      ) : null}
      <div className="grid gap-2">
        <span>Sample rate</span>
        <MenuSelect
          label="Sample rate"
          value={String(o.rate)}
          options={availableRates(format).map((value) => ({
            value,
            label:
              value === "Original"
                ? availableRates(format) === rates
                  ? "Original"
                  : "Auto · match when supported"
                : Number(value) / 1000 + " kHz",
          }))}
          change={(rate) => change({ rate })}
        />
      </div>
      <ChoiceRow
        label="Output channels"
        value={String(o.layout)}
        values={layouts}
        set={(layout) => change({ layout })}
      />
      <details className="border-t pt-3">
        <summary className="cursor-pointer font-medium">
          Audio effects{effect !== 7 ? " · " + o.effect : ""}
        </summary>
        <div className="mt-3 grid gap-3">
          {control("effect")}
          {effectKeys[effect].map(control)}
        </div>
      </details>
    </section>
  )
}
