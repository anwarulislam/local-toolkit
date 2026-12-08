import { pageMetadata } from "@/core/site"
import Link from "next/link"
export const metadata = pageMetadata("/privacy/")
export default function Privacy() {
  return (
    <main id="main">
      <header className="tool-head">
        <p className="eyebrow">LOCAL PROCESSING</p>
        <h1>Privacy</h1>
        <p>Your files and pasted text are processed on this device.</p>
      </header>
      <section className="panel preferences">
        <h2>What the site stores</h2>
        <p>
          This browser stores your starred tools, visit counts and times,
          preferences and up to 30 recent file entries. File entries contain a
          name, size, last opening time, tool and a small preview for supported
          images. File copies are off by default. You can opt in to storing
          files up to 25 MiB in this browser’s IndexedDB to reopen them.
          Removing an entry or turning off copies deletes the associated saved
          copy. Use Settings to disable either history or erase both.
        </p>
        <h2>Network and downloads</h2>
        <p>
          The browser requests the site and its processing modules from the
          host. The host may log page and asset requests. The toolkit has no
          upload endpoint, remote conversion service or analytics integration.
          An uncached tool needs a connection to load its code.
        </p>
        <h2>Clear your history</h2>
        <p>
          Remove saved preferences and tool history in{" "}
          <Link className="underline" href="/settings/">
            Settings
          </Link>
          . Downloaded files remain wherever you saved them.
        </p>
      </section>
    </main>
  )
}
