import { BrowserPage } from "./browser-page"
import { KeyboardPage } from "./keyboard-page"
import { AgentPage } from "./agent-page"
export function DiagnosticsPage({ id }: { id: string }) {
  return id === "user-agent" ? (
    <AgentPage />
  ) : id === "keyboard-tester" ? (
    <KeyboardPage />
  ) : (
    <BrowserPage />
  )
}
