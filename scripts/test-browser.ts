import { chromium, type ConnectOverCDPTransport } from "playwright-core"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

export async function launchTestBrowser() {
  const executablePath = Bun.env.CHROMIUM_PATH || chromium.executablePath()
  if (process.platform !== "win32" && !Bun.env.TEST_CHROMIUM_TCP) {
    const browser = await chromium.launch({
      executablePath: Bun.env.CHROMIUM_PATH || undefined,
      headless: true,
    })
    return { browser, close: () => browser.close() }
  }

  // Bun on Windows cannot reliably carry Chromium's extra protocol pipes.
  // Use a fresh test profile and let the OS choose a loopback port.
  const profile = await mkdtemp(join(tmpdir(), "local-toolkit-chromium-"))
  const child = Bun.spawn(
    [
      executablePath,
      "--headless",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--remote-debugging-address=127.0.0.1",
      "--remote-debugging-port=0",
      "--user-data-dir=" + profile,
      "about:blank",
    ],
    { stdout: "ignore", stderr: "inherit" },
  )
  async function cleanup() {
    if (child.exitCode === null) child.kill()
    await child.exited
    await rm(profile, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    })
  }
  try {
    const deadline = Date.now() + 30_000
    while (Date.now() < deadline && child.exitCode === null) {
      const text = await readFile(
        join(profile, "DevToolsActivePort"),
        "utf8",
      ).catch(() => "")
      const [port, path] = text.trim().split(/\r?\n/)
      if (/^\d+$/.test(port) && path?.startsWith("/devtools/browser/")) {
        const ws = new WebSocket("ws://127.0.0.1:" + port + path)
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            ws.close()
            reject(new Error("Timed out connecting to test Chromium"))
          }, 10000)
          ws.onopen = () => {
            clearTimeout(timeout)
            resolve()
          }
          ws.onerror = () => {
            clearTimeout(timeout)
            reject(new Error("Could not connect to test Chromium"))
          }
        })
        const transport: ConnectOverCDPTransport = {
          send: (message) => ws.send(JSON.stringify(message)),
          close: () => ws.close(),
        }
        ws.onmessage = (e) => transport.onmessage?.(JSON.parse(String(e.data)))
        ws.onclose = (e) => transport.onclose?.(e.reason)
        const browser = await chromium.connectOverCDP(transport, {
          timeout: 15000,
        })
        return {
          browser,
          close: async () => {
            try {
              const session = await browser.newBrowserCDPSession()
              await session.send("Browser.close").catch(() => {})
              await browser.close()
            } finally {
              await cleanup()
            }
          },
        }
      }
      await Bun.sleep(100)
    }
    throw new Error("Test Chromium did not open a loopback connection")
  } catch (error) {
    await cleanup()
    throw error
  }
}
