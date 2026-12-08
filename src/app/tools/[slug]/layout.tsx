import { byId, collections } from "@/catalog"
import { absolute, sitePages } from "@/core/site"
import { notFound } from "next/navigation"

export default async function ToolLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params,
    tool = byId.get(slug),
    page = sitePages.get("/tools/" + slug + "/")
  if (!tool || !page) notFound()
  const category = collections.find((c) => c.id === tool.owner)!
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: tool.name,
        description: tool.summary,
        url: absolute(page.path),
        image: absolute("/share/" + page.image),
        operatingSystem: "Any",
        applicationCategory: "UtilitiesApplication",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          ["Local Toolkit", "/"],
          [category.name, "/" + category.id + "/"],
          [tool.name, page.path],
        ].map(([name, path], i) => ({
          "@type": "ListItem",
          position: i + 1,
          name,
          item: absolute(path),
        })),
      },
    ],
  }
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data).replace(/</g, "\\u003c"),
        }}
      />
      {children}
    </>
  )
}
