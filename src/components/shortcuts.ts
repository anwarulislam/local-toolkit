import {
  FolderOpen,
  Keyboard,
  PanelLeft,
  Star,
  Workflow,
  MousePointer2,
  Settings2,
  Play,
  Copy,
  Download,
  Search,
} from "lucide-react"

export type Panel = "search" | "related" | "shortcuts"
export function openPanel(panel: Panel) {
  window.dispatchEvent(new CustomEvent("toolkit-search", { detail: panel }))
}
function firstControl(selector: string) {
  return [...document.querySelectorAll<HTMLElement>(selector)].find(
    (el) =>
      el.getClientRects().length &&
      !el.matches(':disabled,[aria-disabled="true"]'),
  )
}

const search = {
  name: "Search tools",
  icon: Search,
  keys: ["Mod", "K"],
  panel: "search",
} as const
const help = {
  name: "Keyboard shortcuts",
  icon: Keyboard,
  keys: ["?"],
  panel: "shortcuts",
} as const
const actions = [
  search,
  help,
  {
    name: "Open files",
    icon: FolderOpen,
    keys: ["Alt", "O"],
    selector: "[data-open-files]",
  },
  {
    name: "Toggle sidebar",
    icon: PanelLeft,
    keys: ["Alt", "B"],
    selector: "[data-sidebar-toggle]",
  },
  {
    name: "Related tools",
    icon: Workflow,
    keys: ["Alt", "R"],
    panel: "related",
    selector: "[data-related]",
  },
  {
    name: "Toggle favorite",
    icon: Star,
    keys: ["Alt", "S"],
    selector: "[data-favorite]",
  },
  {
    name: "Focus input",
    icon: MousePointer2,
    keys: ["Alt", "I"],
    focus: true,
    selector: `#main :is(textarea,input:not([type=hidden],[type=file],[type=checkbox],[type=radio],[type=range],[type=color]),[contenteditable=true]):not([readonly]), #main [data-choose-files]`,
  },
  {
    name: "Tool options",
    icon: Settings2,
    keys: ["Alt", "P"],
    selector: "[data-show-options], .bench-inspector",
  },
  {
    name: "Run tool",
    icon: Play,
    keys: ["Mod", "Enter"],
    selector: "[data-tool-run]",
  },
  {
    name: "Copy result",
    icon: Copy,
    keys: ["Mod", "Shift", "Enter"],
    selector: "[data-copy-result], .bench-commands [data-copy]",
  },
  {
    name: "Download result",
    icon: Download,
    keys: ["Mod", "S"],
    selector: "[data-tool-save]",
  },
] as const
export type Action = (typeof actions)[number]
export function availableActions() {
  return actions.filter((a) => !("selector" in a) || firstControl(a.selector))
}
export function perform(action: Action, event?: KeyboardEvent) {
  const target =
    "selector" in action ? firstControl(action.selector) : undefined
  if ("selector" in action && !target) return
  event?.preventDefault()
  if ("panel" in action) {
    openPanel(action.panel)
    return
  }
  if (!target) return
  if ("focus" in action || target.matches(".bench-inspector")) target.focus()
  else target.click()
}

export function shortcutFor(e: KeyboardEvent) {
  if (
    e.defaultPrevented ||
    e.isComposing ||
    e.repeat ||
    (e.ctrlKey && e.metaKey)
  )
    return
  const mod = e.metaKey || e.ctrlKey
  if (mod && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k")
    return search
  if (!mod && !e.altKey && e.key !== "/" && e.key !== "?") return
  if (location.pathname.includes("/keyboard-tester")) return
  const target = e.target instanceof Element ? e.target : null
  if (target?.closest('[contenteditable=true], [role="combobox"], .cm-editor'))
    return
  if (mod) {
    if (e.altKey) return
    return actions.find(
      (a) =>
        a.keys[0] === "Mod" &&
        (a.keys.length === 3) === e.shiftKey &&
        a.keys.at(-1)?.toLowerCase() === e.key.toLowerCase(),
    )
  }
  if (target?.closest("textarea,input,select,[role=textbox]")) return
  if (e.altKey) {
    if (e.shiftKey) return
    return actions.find(
      (a) => a.keys[0] === "Alt" && e.code === "Key" + a.keys[1],
    )
  }
  if (e.key === "/") return search
  if (e.key === "?") return help
}
