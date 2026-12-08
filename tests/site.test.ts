import { test, expect } from "bun:test"
import { collections } from "../src/catalog"
import { liveIds } from "../src/core/manifest"
import { absolute, sitePages, pageMetadata } from "../src/core/site"
import sitemap from "../src/app/sitemap"
import robots from "../src/app/robots"
test("all routes have a unique canonical URL and social card", () => {
  const paths = [
    "/",
    "/privacy/",
    "/contact/",
    "/settings/",
    "/favorites/",
    "/recent/",
    ...collections.map((c) => "/" + c.id + "/"),
    ...liveIds.map((id) => "/tools/" + id + "/"),
  ]
  const images = new Set<string>(),
    titles = new Set<string>()
  for (const path of paths) {
    const p = sitePages.get(path)!,
      meta = pageMetadata(path)
    expect(meta.alternates?.canonical).toBe(absolute(path))
    expect(meta.description).toBeTruthy()
    expect(meta.openGraph?.url).toBe(absolute(path))
    expect(meta.twitter?.images).toEqual(meta.openGraph?.images)
    expect(meta.openGraph?.images).toMatchObject([
      { url: absolute("/share/" + p.image), width: 1200, height: 630 },
    ])
    images.add(p.image)
    titles.add(p.title)
  }
  expect(images.size).toBe(paths.length)
  expect(titles.size).toBe(paths.length)
})
test("sitemap covers live tools and omits personal and empty pages", () => {
  const urls = new Set(sitemap().map((p) => p.url))
  for (const id of liveIds)
    expect(urls.has(absolute("/tools/" + id + "/"))).toBe(true)
  for (const path of ["/settings/", "/recent/", "/favorites/", "/career/"]) {
    expect(urls.has(absolute(path))).toBe(false)
    expect(pageMetadata(path).robots).toMatchObject({ index: false })
  }
  expect(robots().sitemap).toBe(absolute("/sitemap.xml"))
})
