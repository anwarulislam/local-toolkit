import { site } from "@/core/site"
import { themeBoot } from "@/core/themes"
import { AppShell } from "@/components/app-shell"
import "./globals.css"
import "./workbench.css"
import "./preferences.css"
import type { Metadata } from "next"
export const metadata: Metadata = {
  metadataBase: site,
  applicationName: "Local Toolkit",
  icons: { icon: "/local-toolkit.svg" },
  title: { default: "Local Toolkit", template: "%s · Local Toolkit" },
  description: "Local tools for your everyday files and data.",
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
