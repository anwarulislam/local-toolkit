"use client"
import { useState, useMemo, useEffect, useRef } from "react"
import { ChevronDown, ChevronUp, X, Plus } from "lucide-react"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Card } from "../ui/card"
import { Alert, AlertDescription } from "../ui/alert"
import { FilePicker } from "../file-picker"
import { BenchFrame } from "../bench-frame"
import { ChoiceRow } from "../inspector"
import { Amount } from "../codes/controls"
import { useLocalFiles } from "../use-local-images"
import { useObjectUrl } from "../use-image-job"
import { downloadResult } from "../pdf/use-document"
import { useAudioPlayer } from "./use-audio"
import { decodeAudio, seconds, audioClock, type PCM } from "@/core/engines/pcm"
import { joinAudio, wavResult } from "@/core/engines/audio-edit"
import { trackAccept, joinModes } from "@/core/engines/audio-edit-specs"
export function JoinPage() {
  const list = useLocalFiles("audio-joiner", false, "audio/,video/"),
    { files } = list,
    cache = useRef(new WeakMap<File, Promise<PCM>>()),
    [reply, R] = useState<{ files: File[]; clips?: PCM[]; error?: string }>(),
    [mode, M] = useState(joinModes[0]),
    [gap, G] = useState(0.5),
    player = useAudioPlayer(),
    picker = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!files.length) return
    let active = true
    Promise.all(
      files.map((f) => {
        let c = cache.current.get(f)
        if (!c) {
          c = decodeAudio(f)
          cache.current.set(f, c)
        }
        return c
      }),
    )
      .then((clips) => {
        if (active) R({ files, clips })
      })
      .catch((e) => {
        if (active)
          R({
            files,
            error: e instanceof Error ? e.message : "Cannot decode this file.",
          })
      })
    return () => {
      active = false
    }
  }, [files])
  const clips = reply?.files === files ? reply.clips : undefined,
    ready = useMemo(() => {
      if (!clips?.length) return
      try {
        const a = joinAudio(clips, mode, gap)
        return {
          r: wavResult(a, "joined.wav"),
          length: seconds(a),
          rate: a.rate,
        }
      } catch (e) {
        return {
          error: e instanceof Error ? e.message : "Could not join these clips.",
        }
      }
    }, [clips, mode, gap]),
    r = ready?.r,
    url = useObjectUrl(r?.value),
    error =
      list.error ||
      (reply?.files === files && reply.error) ||
      ready?.error ||
      player.error
  useEffect(() => {
    player.stop()
  }, [files, mode, gap, player.stop])
  return (
    <BenchFrame
      id="audio-joiner"
      status={
        r
          ? `${files.length} clips → ${audioClock(ready.length!)} · ${ready.rate! / 1000} kHz`
          : "Open audio clips"
      }
      commands={
        files.length > 0 && (
          <>
            <Button size="sm" variant="outline" onClick={list.clear}>
              Clear
            </Button>
            <Button
              size="sm"
              disabled={!r}
              onClick={() => r && downloadResult(r.value, r.mime, r.filename)}
            >
              Save WAV
            </Button>
          </>
        )
      }
    >
      {error && (
        <Alert>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {files.length === 0 ? (
        <div className="canvas-zone">
          {list.hint && <p>Choose {list.hint} again to continue.</p>}
          <FilePicker
            title="Drop audio files"
            label="Open audio clips"
            description="Reorder your clips, choose a silence gap or crossfade, and save them as one WAV."
            accept={trackAccept}
            multiple
            onFiles={list.add}
          />
        </div>
      ) : (
        <div className="audio-workspace">
          <Card className="audio-card">
            <ol className="audio-queue">
              {files.map((f, i) => (
                <li key={i}>
                  <span>{i + 1}</span>
                  <strong>{f.name}</strong>
                  <small>{clips ? audioClock(seconds(clips[i])) : "…"}</small>
                  {[
                    [
                      ChevronUp,
                      "Move " + f.name + " up",
                      () => list.move(i, i - 1),
                      !i,
                    ],
                    [
                      ChevronDown,
                      "Move " + f.name + " down",
                      () => list.move(i, i + 1),
                      i === files.length - 1,
                    ],
                    [X, "Remove " + f.name, () => list.remove(i), false],
                  ].map(([Icon, label, act, disabled]) => {
                    const Symbol = Icon as typeof X
                    return (
                      <Button
                        key={String(label)}
                        variant="ghost"
                        size="icon-sm"
                        aria-label={String(label)}
                        disabled={!!disabled}
                        onClick={act as () => void}
                      >
                        <Symbol />
                      </Button>
                    )
                  })}
                </li>
              ))}
            </ol>
            <Input
              type="file"
              hidden
              multiple
              ref={picker}
              aria-label="Append audio clips"
              accept={trackAccept}
              onChange={(e) => {
                list.add(Array.from(e.target.files || []))
                e.target.value = ""
              }}
            />
            <Button variant="outline" onClick={() => picker.current?.click()}>
              <Plus />
              Add files
            </Button>
          </Card>
          <Card className="audio-card">
            <ChoiceRow
              label="Transition"
              values={joinModes}
              value={mode}
              set={(s) => {
                M(s)
                if (s === joinModes[1]) G(Math.min(gap, 3))
              }}
            />
            <Amount
              label={mode === "Crossfade" ? "Crossfade" : "Gap"}
              min={0}
              max={mode === "Crossfade" ? 3 : 5}
              step={0.1}
              value={gap}
              change={G}
              unit="s"
            />
            <Button
              variant="outline"
              disabled={!url}
              onClick={() => void player.play("result", url || "")}
            >
              {player.playing
                ? "Stop"
                : "Play result" +
                  (r ? " (" + audioClock(ready.length!) + ")" : "")}
            </Button>
          </Card>
        </div>
      )}
    </BenchFrame>
  )
}
