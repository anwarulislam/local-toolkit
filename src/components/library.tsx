"use client"
import { GlobalUpload } from "./drop"
import { Shortcut } from "./file-picker"
import { useEffect, useRef, useState } from "react"
import { SearchPalette } from "./command-palette"
import Link from "next/link"
import { dispatch, useLibrary } from "./use-library"
import { Button } from "./ui/button"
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
import { Field, FieldLabel, FieldDescription, FieldGroup } from "./ui/field"
import { NativeSelect, NativeSelectOption } from "./ui/native-select"
import { Checkbox } from "./ui/checkbox"
import { LibrarySections } from "./library-views"
import { Search, Star, Settings } from "lucide-react"
export function ShellActions() {
  const [open, setOpen] = useState(false),
    l = useLibrary()
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    const show = () => setOpen(true)
    window.addEventListener("toolkit-search", show)
    window.addEventListener("keydown", key)
    return () => {
      window.removeEventListener("keydown", key)
      window.removeEventListener("toolkit-search", show)
    }
  }, [])
  useEffect(() => {
    const dark = matchMedia("(prefers-color-scheme: dark)")
    const apply = () =>
      document.documentElement.classList.toggle(
        "dark",
        l.theme === "dark" || (l.theme === "system" && dark.matches),
      )
    apply()
    dark.addEventListener("change", apply)
    return () => dark.removeEventListener("change", apply)
  }, [l.theme])
  return (
    <div className="mast-actions">
      <Button
        variant="outline"
        aria-label="Search tools"
        onClick={() => {
          setOpen(true)
        }}
      >
        <Search data-icon="inline-start" />
        <span className="search-caption">Search tools</span>
        <Shortcut letter="K" />
      </Button>
      <GlobalUpload />
      <Link href="/settings/" aria-label="Settings">
        <Settings size={19} />
      </Link>
      <Link className="local" href="/privacy/">
        <i />
        Local
      </Link>
      {open && <SearchPalette library={l} close={() => setOpen(false)} />}
    </div>
  )
}
export function LibraryActions({
  id,
  compact = false,
}: {
  id: string
  compact?: boolean
}) {
  const l = useLibrary(),
    fav = l.favorites.includes(id)
  const recorded = useRef("")
  useEffect(() => {
    if (recorded.current === id) return
    recorded.current = id
    dispatch({ type: "visit", id, at: Date.now() })
  }, [id])
  return (
    <Button
      variant="outline"
      size={compact ? "icon-sm" : "default"}
      aria-label={fav ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={fav}
      onClick={() => dispatch({ type: "star", id })}
    >
      <Star data-icon="inline-start" fill={fav ? "currentColor" : "none"} />
      {!compact && (fav ? "Favorited" : "Add to favorites")}
    </Button>
  )
}
export function LibraryPage({
  kind,
}: {
  kind: "recent" | "favorites" | "settings"
}) {
  const l = useLibrary(),
    [confirm, setConfirm] = useState(false)
  return (
    <main id="main">
      <header className="tool-head">
        <p className="eyebrow">YOUR WORKSPACE</p>
        <h1>
          {kind === "favorites"
            ? "Your tools"
            : kind[0].toUpperCase() + kind.slice(1)}
        </h1>
      </header>
      {kind === "settings" ? (
        <div className="panel preferences">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="appearance">Appearance</FieldLabel>
              <NativeSelect
                id="appearance"
                value={l.theme}
                onChange={(e) =>
                  dispatch({
                    type: "theme",
                    theme: e.target.value as typeof l.theme,
                  })
                }
              >
                <NativeSelectOption value="light">Light</NativeSelectOption>
                <NativeSelectOption value="dark">Dark</NativeSelectOption>
                <NativeSelectOption value="system">System</NativeSelectOption>
              </NativeSelect>
            </Field>
            <Field orientation="horizontal">
              <Checkbox
                id="remember-history"
                checked={l.remember}
                onCheckedChange={(v) =>
                  dispatch({ type: "remember", value: v === true })
                }
              />
              <FieldLabel htmlFor="remember-history">
                Remember recently opened tools
              </FieldLabel>
            </Field>
            <FieldDescription>
              Turning this off clears visit counts and times.
            </FieldDescription>
            <Field orientation="horizontal">
              <Checkbox
                id="remember-files"
                checked={l.rememberFiles}
                onCheckedChange={(v) =>
                  dispatch({ type: "rememberFiles", value: v === true })
                }
              />
              <FieldLabel htmlFor="remember-files">
                Remember recent files
              </FieldLabel>
            </Field>
            <FieldDescription>
              Keep names, sizes and small image previews in this browser.
              Turning this off clears the file list.
            </FieldDescription>
            <Field orientation="horizontal">
              <Checkbox
                id="keep-copies"
                disabled={!l.rememberFiles}
                checked={l.keepCopies}
                onCheckedChange={(v) =>
                  dispatch({ type: "keepCopies", value: v === true })
                }
              />
              <FieldLabel htmlFor="keep-copies">
                Keep copies of recent files
              </FieldLabel>
            </Field>
            <FieldDescription>
              Save future files up to 25 MiB on this device for one-click
              reopening. Off by default. Turning this off deletes the saved
              copies.
            </FieldDescription>
          </FieldGroup>
          <div className="toolbar">
            <Button
              variant="outline"
              onClick={() => dispatch({ type: "clearHistory" })}
            >
              Clear tool history
            </Button>
            <Button
              variant="outline"
              onClick={() => dispatch({ type: "clearFiles" })}
            >
              Clear recent files
            </Button>
            <Button variant="destructive" onClick={() => setConfirm(true)}>
              Erase local data
            </Button>
          </div>
          <Link className="underline" href="/privacy/">
            Privacy details
          </Link>
          <AlertDialog open={confirm} onOpenChange={setConfirm}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Erase Local Toolkit data?</AlertDialogTitle>
                <AlertDialogDescription>
                  This clears favorites, tool history and preferences in this
                  browser. Your original files stay on your device.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    dispatch({ type: "erase" })
                    setConfirm(false)
                  }}
                >
                  Erase everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ) : (
        <LibrarySections kind={kind} />
      )}
    </main>
  )
}
