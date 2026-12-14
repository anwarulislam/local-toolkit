# Local Toolkit

A collection of local-first tools built with Next.js, Tailwind CSS and shadcn/ui. Each processing engine can be called directly from JavaScript or TypeScript. The web app supplies controls, previews and downloads. The [catalog](src/catalog/generated.json) lists the tools and their categories. The [manifest](src/core/manifest.ts) identifies the available processing engines. The optional `plans/` folder stays local and is ignored by Git.

[View the implementation checklist](docs/implementation-checklist.md) for completed work, remaining tools and the shared workspace checklist.

## Install and run

Install [Bun](https://bun.sh/docs/installation) on macOS, Linux or Windows. Use Bun 1.3.14 to match this project's lockfile workflow. Open a terminal in the directory containing this README and run:

```sh
bun install --frozen-lockfile
bun run dev
```

Visit [localhost on port 3000](http://localhost:3000). No database, account, API key or environment file is needed. If the port is busy, run `bun run dev --port 3001`. Stop the process with Ctrl+C.

## Search and favorites

Press **⌘K** on macOS or **Ctrl+K** on Windows and Linux to find a tool, category, recent file or action. Use the arrow keys to move, Enter to open and Escape to close. Star a tool beside its title to pin it to Favorites, the dashboard and the top of search. The directory and sidebar understand multiword searches and common typos. In the directory, Enter opens the top match and ↓ moves focus to its card.

Focus a dropdown and start typing to filter options. Use ↑ and ↓ to highlight a match and Enter to apply it. Escape closes the list without changing the value.

## Keyboard shortcuts

Press **?** or select the keyboard icon for a searchable list of actions available on the current page. Choose an action from that list to run it. On a phone, open search and tap **Shortcuts**.

| Keys                 | Action                                         |
| -------------------- | ---------------------------------------------- |
| `/` or `Ctrl/⌘ K`    | Search tools, files and actions                |
| `Alt O`              | Open files                                     |
| `Alt B`              | Collapse or expand the desktop sidebar         |
| `Alt R`              | Search related tools                           |
| `Alt S`              | Add or remove the current favorite             |
| `Alt I`              | Focus the first editable input or file chooser |
| `Alt P`              | Focus or open tool options                     |
| `Ctrl/⌘ Enter`       | Run the tool                                   |
| `Ctrl/⌘ Shift Enter` | Copy the result                                |
| `Ctrl/⌘ S`           | Download the result or open export options     |

Run, copy and download shortcuts depend on the workspace and whether the action is ready. Use Option for Alt on a Mac. Single-key and Alt shortcuts stay out of text entry. Turn off **Single-key shortcuts** in Settings to disable `/` and `?`.

In the shared text workspace, **Use result as input** sends the output back to the editor. **Undo** restores the previous input after clearing it or replacing it with an example, file or result. Editing the text discards that one-step backup.

[Command palette](docs/screenshots/command-palette.png) · [Text workspace](docs/screenshots/text-workspace.png) · [Searchable options on mobile](docs/screenshots/search-options-mobile.png) · [Library behavior notes](docs/search-and-library.md)

## Open a file

Use the **Open files** folder button in the top bar or drop a file on the dashboard. Choose a suggested tool to open the same file there. Unknown formats can go to File Inspector. Recent keeps up to 30 file entries and 30 tool visits in this browser. File entries include names, sizes and small image previews. To reopen a file after refresh, choose it again or enable **Keep copies of recent files** in Settings before opening it. Copies are off by default and limited to 25 MiB per file.

| Tool              | After opening an image                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Screenshot Studio | Choose **Design** or an annotation in the editing rail beside the canvas. Change the frame, background or selected annotation in the right sidebar. **Export** opens format and scale controls, then **Download** saves the rendered image. |
| Image Compressor  | Drag the divider across the image to compare the original and output. Change format, quality or maximum dimension in the sidebar. The output size and savings update before you download.                                                   |
| Image Resizer     | Choose pixels, a percentage or a size preset. Use the aspect-ratio lock when editing pixel dimensions. The preview shows the result before you download.                                                                                    |

On phones, opening a file keeps the preview visible. Tap **Design**, **Compression** or **Resize** in the bottom bar to open settings.

[Global uploader](docs/screenshots/open-files.png) · [Screenshot Studio](docs/screenshots/screenshot-studio.png) · [Compressor](docs/screenshots/image-compressor.png) · [Resizer](docs/screenshots/image-resizer.png) · [Phone layout](docs/screenshots/image-compressor-mobile.png)

## Batch image processing

Open **Batch Resize** to resize a queue of images, or **Batch Converter** to save a queue in one format. **Batch Compressor** defaults to WebP at 72% quality and keeps the original dimensions. It reports how much smaller or larger each output is, plus the combined change across successful images. The converter defaults to PNG at the original dimensions. When converting transparency to JPEG, choose the fill color in the sidebar. Set the defaults in the right sidebar, or open the settings beside one filename to override them for that image. On a phone, tap **Batch settings**. Choose **Process**, then **Download ZIP**. Each archive includes the successful images and a `manifest.json` that records dimensions, output names and any errors. Duplicate filenames are numbered. Canceling a job leaves its inputs available.

[View the batch image workspace](docs/screenshots/batch-images.png).

The browser SDK accepts an ordered array of files. Pass an optional fourth argument for per-image settings, progress or an `AbortSignal`:

```ts
await runTool(
  "batch-resize",
  files,
  { resize: "Max size", longest: 1200 },
  {
    itemOptions: [{ resize: "Percent", percent: 50 }],
    onItem: (item) => console.log(item.name, item.output ?? item.error),
  },
)
```

The CLI accepts repeated inputs, for example `bun run tool batch-resize --input first.png --input second.jpg --output images.zip`. Batches support up to 100 files, 32 MiB per image and 96 MiB each for batch input and encoded images. GIF exports one frame. BMP and GIF export as PNG when **Same** is selected. AVIF encoding depends on browser support.

## Test, lint and format

| Command                   | Purpose                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `bun test`                | Run engine, registry and integration tests                           |
| `bun run lint`            | Check code with Oxlint                                               |
| `bun run format`          | Format implementation files with Prettier                            |
| `bun run format:check`    | Check formatting without changing files                              |
| `bun run typecheck`       | Check TypeScript                                                     |
| `bun run check`           | Run tests, lint, formatting checks and type checking                 |
| `bun run build`           | Generate the production site in `out/`                               |
| `bun run preview`         | Serve the built site locally                                         |
| `bun run test:browser`    | Test built routes, tool workflows, shortcuts and exports in Chromium |
| `bun run test:workspaces` | Check every built tool for layout, labels and keyboard focus         |

Build before running either browser suite. Set `CHROMIUM_PATH` to an installed Chrome or Chromium executable if Playwright's browser is unavailable.

The [CI workflow](.github/workflows/check.yml) runs installation, checks, static export and Chromium smoke tests on Linux, macOS and Windows when GitHub Actions is enabled. The Linux job also checks keyboard focus and desktop and phone layouts across the catalog.

Use Bun for dependency installation, package scripts and tests on all platforms. Keep `bun.lock` in Git and use `bun add` or `bun add -d` to update it. Prettier is the formatter. Biome is the fallback if Prettier becomes unavailable.

## Deploy

Select the directory containing this README as the hosting project's root. This standalone repository uses the default root. If you embed it in a monorepo, choose the toolkit subdirectory.

| Host                                                                                                             | Setup                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)                                                   | Import the repository. Use the **Other** preset for a plain static deployment. The included `vercel.json` sets the install command, build command and output directory.                                                                                                                                                                                                      |
| [Cloudflare Pages](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/) | Create a Pages project and connect the repository. Use **None** for the preset, `bun run build` for the build and `out` for the output directory. Set `BUN_VERSION` to `1.3.14` on a build image with Bun support. For this repository, each push to `main` triggers the production build for [kit.anwar.bd](https://kit.anwar.bd). Preview branch deployments are disabled. |
| Other static hosts                                                                                               | Run `bun install --frozen-lockfile` and `bun run build`. Publish everything inside `out/` at the domain root, enable directory indexes and use `404.html` for missing pages.                                                                                                                                                                                                 |

The hosted site needs HTTPS for browser capabilities such as clipboard access. Production serves static files. There is no Next.js server to start. To check a deployment, open a tool directly by URL, refresh it, process a local sample and open a nonexistent URL to verify the 404. Use [Next.js static export documentation](https://nextjs.org/docs/app/guides/static-exports) when adding routes.

## Programmatic use

Keep tool definitions and processing functions in `src/core/`. Call the same exported functions from a browser script, a worker, a Bun test or a different UI. Browser-only capabilities such as image decoding can be supplied through adapters. React components own interaction state and never define the underlying transformation.

For example, run the JSON formatter from a shell on any supported OS:

```sh
bun run tool --list
bun run tool json-formatter --describe
bun run tool json-formatter --input example.json --output formatted.json
```

In TypeScript, import the same headless API from the project:

```ts
import { runTool } from "./src/core"

const result = await runTool("json-formatter", '{"a":[1,2]}', {
  indent: "4 spaces",
})
console.log(result.value)
```

To check the production UI in a real browser, run `bunx --bun playwright-core install chromium` once, then `bun run build` and `bun run test:browser`. Set `CHROMIUM_PATH` if you prefer an existing Chromium or Chrome executable. This check starts its own temporary local preview.

Every production build also publishes a standalone browser module. From a page or module worker on the same origin, import `runTool` from `/sdk/index.js`. It has no dependency on Next.js or React. For example, `await runTool("image-compress", file, { format: "WebP", quality: 75 })` returns a Blob, MIME type, suggested filename and size metrics.

For image tools in the CLI, install Chromium once using the browser-test command above. Then run `bun run tool image-compress --input photo.jpg --output result.webp`. Bun invokes the same engine in a local headless browser and blocks external requests. Ordinary text tools need no browser installation.

For tools that take several files, pass an ordered `Blob[]` to `runTool`, or repeat the CLI input flag. For example, `bun run tool pdf-merge --input first.pdf --input second.pdf --output combined.pdf` preserves the order of the inputs.

To build your own file chooser, call `recognizeFiles` and `suggestTools` from the browser SDK. Recognition reads a small local sample. Suggestions are ordered tool IDs and respect the number of selected files.

```js
import { recognizeFiles, suggestTools } from "/sdk/index.js"

const files = Array.from(fileInput.files)
const compatibleToolIds = suggestTools(await recognizeFiles(files))
```

## Appearance and navigation

Settings stores the workspace palette, light/dark/system mode and desktop sidebar width in this browser. Iris, Lagoon, Ember, Tide and Berry each include both modes. System follows changes to the device setting. Reduced-motion preferences disable the sidebar spring and animated transitions.

Hover over a desktop sidebar category to search its available tools. You can also focus its button, press Enter, type a query and use the arrow keys and Enter to open a result. Escape dismisses the menu. On a phone, open Browse navigation and tap a category to search it. [Light appearance](docs/screenshots/settings-themes.png) · [Dark appearance](docs/screenshots/settings-dark.png) · [View the searchable sidebar](docs/screenshots/sidebar-search.png).

[The contact page](src/app/contact/page.tsx) provides separate email drafts for bugs, tool requests and feedback. When hosting your own copy, set `NEXT_PUBLIC_CONTACT_EMAIL` before building to use your inbox. Optionally set `NEXT_PUBLIC_SUPPORT_URL` for your support destination. The default support link opens Contact.

PDF rendering uses Mozilla PDF.js. Both `bun run dev` and `bun run build` copy its worker, character maps, fonts and image decoders into the site. Include the resulting `vendor/pdfjs/` directory when hosting the static export. No CDN or remote document service is required.

For a local production build on a disk with little free space, set the environment variable `TOOLKIT_NO_BUILD_CACHE=1`. This skips Webpack’s persistent cache. The exported application is unchanged.
