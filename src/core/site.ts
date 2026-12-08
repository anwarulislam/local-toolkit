import type { Metadata } from "next"
import { byId, collections } from "../catalog"
import { liveIds } from "./manifest"

export const site = new URL(process.env.SITE_URL || "https://kit.anwar.bd/")
const brand = "Local Toolkit"
const descriptions: Record<string, string> = {
  images:
    "Resize photos, compress images, convert formats and create icons directly in your browser.",
  pdf: "Merge, split, compress and annotate PDFs. Organize pages and extract text on your device.",
  data: "Explore CSV files, clean spreadsheets, validate JSON and convert between data formats.",
  developer:
    "Test regular expressions, compare code, format SQL and inspect HTTP requests in your browser.",
  text: "Count words, clean up text, compare drafts and preview Markdown in your browser.",
  design:
    "Build palettes, check colour contrast, preview typography and generate CSS styles.",
  career: "Find career opportunities and partner placements on Local Toolkit.",
  files:
    "Inspect files, compare folders, create ZIP archives and rename files in batches.",
  utilities:
    "Convert units, calculate percentages, compare time zones and create QR codes in your browser.",
  business:
    "Prepare invoices, quotes and receipts, calculate margins and estimate project costs.",
  social:
    "Resize social media images, format captions and prepare posts for Instagram, LinkedIn and more.",
  security:
    "Generate passwords, calculate checksums and remove private metadata from files on your device.",
  media:
    "Trim audio, extract video frames, record your screen and convert media in your browser.",
}
type PageInfo = {
  path: string
  title: string
  description: string
  section: string
  index: boolean
  image: string
}
function page(
  path: string,
  title: string,
  description: string,
  section = "Local Toolkit",
  index = true,
): PageInfo {
  return {
    path,
    title,
    description,
    section,
    index,
    image: (path.slice(1, -1).replaceAll("/", "-") || "home") + ".png",
  }
}
const pages = [
  page(
    "/",
    "Free browser tools for everyday tasks",
    "Edit images, merge PDFs, clean data and format code with " +
      liveIds.length +
      " free tools that run in your browser. No account required.",
  ),
  page(
    "/contact/",
    "Contact",
    "Report a bug, request a tool or contact the maintainer of Local Toolkit.",
  ),
  page(
    "/privacy/",
    "Privacy",
    "Learn how Local Toolkit handles your files, local browser storage, network requests and downloads.",
  ),
  page(
    "/favorites/",
    "Favorites",
    "Open the tools you starred in this browser.",
    brand,
    false,
  ),
  page(
    "/recent/",
    "Recent tools and files",
    "Revisit tools and files saved in this browser’s local history.",
    brand,
    false,
  ),
  page(
    "/settings/",
    "Settings",
    "Manage appearance, local file storage and history for this browser.",
    brand,
    false,
  ),
  ...collections.map((c) =>
    page(
      "/" + c.id + "/",
      c.id === "career"
        ? "Career"
        : (c.id === "images"
            ? "Image"
            : c.id === "files"
              ? "File"
              : c.id === "utilities"
                ? "Calculators and utilities"
                : c.id === "social"
                  ? "Social media"
                  : c.name) + (c.id === "utilities" ? "" : " tools"),
      descriptions[c.id],
      "Tool collection",
      c.ids.some((id) => liveIds.includes(id)),
    ),
  ),
  ...liveIds.map((id) => {
    const t = byId.get(id)!
    return page(
      "/tools/" + id + "/",
      t.name,
      t.summary +
        " Use " +
        t.name +
        " in your browser with no account required.",
      collections.find((c) => c.id === t.owner)!.name,
    )
  }),
]
export const sitePages = new Map(pages.map((p) => [p.path, p]))
export const absolute = (path: string) => new URL(path, site).href
export function pageMetadata(path: string): Metadata {
  const p = sitePages.get(path)
  if (!p) throw Error("Missing page metadata for " + path)
  const title = p.title + " · " + brand,
    url = absolute(path),
    description = p.description,
    image = {
      url: absolute("/share/" + p.image),
      width: 1200,
      height: 630,
      alt: title,
      type: "image/png",
    }
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: p.index
      ? { index: true, follow: true, "max-image-preview": "large" }
      : { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: brand,
      locale: "en_US",
      title,
      description,
      url,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  }
}
