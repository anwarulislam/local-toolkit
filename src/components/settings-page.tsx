"use client"
import { openPanel } from "./shortcuts"
import { ActionArrow } from "@/components/action-arrow"
import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { Sun, Moon, Laptop, Trash2 } from "lucide-react"
import { palettes } from "@/core/themes"
import { supportUrl } from "@/core/contact"
import { dispatch, useLibrary, estimatedLibraryBytes } from "./use-library"
import { RadioGroup, RadioGroupItem } from "./ui/radio-group"
import { Switch } from "./ui/switch"
import { Button, buttonVariants } from "./ui/button"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "./ui/alert-dialog"
function Row({
  title,
  detail,
  children,
}: {
  title: string
  detail: ReactNode
  children: ReactNode
}) {
  return (
    <section className="pref-row" aria-label={title}>
      <div>
        <h2>{title}</h2>
        <p>{detail}</p>
      </div>
      <div className="pref-controls">{children}</div>
    </section>
  )
}
function SettingSwitch({
  name,
  value,
  disabled = false,
  onChange,
  on = "On",
  off = "Off",
}: {
  name: string
  value: boolean
  disabled?: boolean
  onChange: (v: boolean) => void
  on?: string
  off?: string
}) {
  return (
    <label className="pref-switch">
      <span aria-hidden>{value ? on : off}</span>
      <Switch
        checked={value}
        disabled={disabled}
        onCheckedChange={onChange}
        aria-label={name}
      />
    </label>
  )
}
const modes = [
  ["light", "Light", Sun],
  ["dark", "Dark", Moon],
  ["system", "System", Laptop],
] as const
export function SettingsPage() {
  const l = useLibrary(),
    [confirm, setConfirm] = useState(false),
    [bytes, setBytes] = useState(0)
  useEffect(() => setBytes(estimatedLibraryBytes()), [l])
  const size =
    bytes < 1024
      ? bytes + " B"
      : bytes < 1048576
        ? (bytes / 1024).toFixed(1) + " KiB"
        : (bytes / 1048576).toFixed(1) + " MiB"
  return (
    <main id="main" className="preference-page">
      <header className="preference-intro">
        <h1>Settings</h1>
        <p>Your preferences and file history stay in this browser.</p>
      </header>
      <Row
        title="Theme"
        detail="Choose a light or dark workspace, or follow your device with System."
      >
        <RadioGroup
          className="pref-choices modes"
          aria-label="Appearance"
          value={l.theme}
          onValueChange={(v) => {
            const m = modes.find((m) => m[0] === v)
            if (m) dispatch({ type: "theme", theme: m[0] })
          }}
        >
          {modes.map(([id, name, Icon]) => (
            <RadioGroupItem key={id} value={id}>
              <span className={"mode-preview mode-" + id} />
              <span>
                <Icon />
                {name}
              </span>
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </Row>
      <Row
        title="Color palette"
        detail="Pick the colors for your workspace. Every palette has a light and a dark version."
      >
        <RadioGroup
          aria-label="Color palette"
          className="pref-choices palettes"
          value={l.palette}
          onValueChange={(v) => {
            const p = palettes.find((p) => p.id === v)
            if (p) dispatch({ type: "palette", palette: p.id })
          }}
        >
          {palettes.map((p) => (
            <RadioGroupItem key={p.id} value={p.id}>
              <span className="palette-preview">
                {p.swatches.map((c) => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
              <span>{p.name}</span>
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </Row>
      <Row
        title="Recent files"
        detail={
          <>
            Show filenames, sizes and small image previews on the dashboard and
            in <Link href="/recent/">Recent</Link>.
          </>
        }
      >
        <SettingSwitch
          name="Remember recent files"
          value={l.rememberFiles}
          onChange={(value) => dispatch({ type: "rememberFiles", value })}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={!l.files.length}
          onClick={() => dispatch({ type: "clearFiles" })}
        >
          <Trash2 />
          Clear
        </Button>
      </Row>
      <Row
        title="Keep copies of recent files"
        detail="Save a local copy of newly opened files up to 25 MiB so you can reopen them in one click. Turning this off removes the saved copies."
      >
        <SettingSwitch
          name="Keep copies of recent files"
          disabled={!l.rememberFiles}
          value={l.keepCopies}
          onChange={(value) => dispatch({ type: "keepCopies", value })}
        />
      </Row>
      <Row
        title="Single-key shortcuts"
        detail="Press / to search or ? for help outside text fields. Shortcuts with modifier keys stay available."
      >
        <SettingSwitch
          name="Single-key shortcuts"
          value={l.quickKeys}
          onChange={(value) => dispatch({ type: "quickKeys", value })}
        />
        <Button
          size="sm"
          variant="outline"
          onClick={() => openPanel("shortcuts")}
        >
          View shortcuts
        </Button>
      </Row>
      <Row
        title="Sidebar"
        detail="Collapse the desktop sidebar to icons for more space. The arrow in the sidebar changes this setting too."
      >
        <SettingSwitch
          name="Expanded sidebar"
          on="Expanded"
          off="Collapsed"
          value={!l.collapsed}
          onChange={(value) => dispatch({ type: "collapsed", value: !value })}
        />
      </Row>
      <Row
        title="Recently used tools"
        detail="Remember opened tools to show your history and order search results."
      >
        <SettingSwitch
          name="Remember recently opened tools"
          value={l.remember}
          onChange={(value) => dispatch({ type: "remember", value })}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={!l.recent.length}
          onClick={() => dispatch({ type: "clearHistory" })}
        >
          <Trash2 />
          Clear tool history
        </Button>
      </Row>
      <Row
        title="Local data"
        detail={
          <>
            {size} estimated for your preferences, favorites, history and saved
            file copies.{" "}
            <Link href="/privacy/">How your data is handled →</Link>
          </>
        }
      >
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setConfirm(true)}
        >
          <Trash2 />
          Erase all local data
        </Button>
      </Row>
      <Row
        title="Support Local Toolkit"
        detail="Have an idea or found a problem? You can reach the maintainer directly."
      >
        <a
          href={supportUrl}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          {supportUrl === "/contact/"
            ? "Contact the maintainer"
            : "Support Local Toolkit"}
          <ActionArrow />
        </a>
      </Row>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Erase Local Toolkit data?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes your favorites, history, preferences and saved file
              copies from this browser. Your original files and downloads stay
              on your device.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => dispatch({ type: "erase" })}
            >
              Erase everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
