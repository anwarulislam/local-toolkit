import { ShellActions } from "@/components/library"
import "./globals.css"
import Link from "next/link"
import type { Metadata } from "next"
import { collections } from "@/catalog"
export const metadata: Metadata = {
  title: { default: "Browser Toolkit", template: "%s · Browser Toolkit" },
  description: "Local tools for your everyday files and data.",
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="mast">
          <Link className="brand" href="/">
            <span className="mark" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            Browser Toolkit
          </Link>
          <ShellActions />
        </header>
        <div className="frame">
          <aside className="rail">
            <p className="eyebrow">WORKSPACE</p>
            <Link href="/">Overview</Link>
            <Link href="/recent/">Recent</Link>
            <Link href="/favorites/">Favorites</Link>
            <Link href="/settings/">Settings</Link>
            <p className="eyebrow">COLLECTIONS</p>
            {collections.map((c, i) => (
              <Link href={"/" + c.id + "/"} key={c.id}>
                <small>{String(i + 1).padStart(2, "0")}</small>
                {c.name}
              </Link>
            ))}
          </aside>
          <div className="pane">
            {children}
            <footer>
              Browser Toolkit <span>Built for local processing</span>
            </footer>
          </div>
        </div>
      </body>
    </html>
  )
}
