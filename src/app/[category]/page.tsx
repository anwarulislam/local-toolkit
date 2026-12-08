import { pageMetadata } from "@/core/site"
import { ToolIcon } from "@/components/tool-icon"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { collectionIcons } from "@/components/collection-icons"
import { liveIds } from "@/core/manifest"
import { collections, byId } from "@/catalog"
import { Catalog } from "@/components/catalog"
import { notFound } from "next/navigation"
export const dynamicParams = false
export const generateStaticParams = () =>
  collections.map((c) => ({ category: c.id }))
type Props = { params: Promise<{ category: string }> }
export async function generateMetadata({ params }: Props) {
  const { category } = await params
  if (!collections.some((c) => c.id === category)) notFound()
  return pageMetadata("/" + category + "/")
}
export default async function Page({ params }: Props) {
  const { category } = await params
  const c = collections.find((x) => x.id === category)
  if (!c) notFound()
  const Icon = collectionIcons[c.id],
    available = c.ids.filter((id) => liveIds.includes(id)),
    featured = (
      category === "images"
        ? ["screenshot-studio", "image-compress", "image-resize"]
        : available
    ).slice(0, 3),
    quick = available.filter((id) => !featured.includes(id)).slice(0, 4)
  return (
    <main id="main">
      <section className="collection-intro">
        <p className="eyebrow">
          {String(collections.indexOf(c) + 1).padStart(2, "0")} / Collection
        </p>
        <h1>{category === "images" ? "Image tools" : c.name}</h1>
        <p>
          {category === "career"
            ? "Career opportunities and approved partner placements."
            : category === "images"
              ? "Edit, compress and convert images on your device."
              : "Browse " +
                c.name.toLowerCase() +
                " tools for work on your device."}
        </p>
        <small>
          {available.length} available · {c.ids.length} cataloged
        </small>
        <Icon aria-hidden className="collection-watermark" />
      </section>
      {!!featured.length && (
        <section className="featured-tools">
          <h2>Featured</h2>
          <div className="featured-grid">
            {featured.map((id, i) => {
              const t = byId.get(id)!
              return (
                <Link key={id} href={"/tools/" + id + "/"}>
                  <Card>
                    <div className="feature-label">
                      {c.name}
                      <span>Featured</span>
                    </div>
                    <div className={"feature-art art-" + i} aria-hidden>
                      <ToolIcon id={id} />
                    </div>
                    <CardContent>
                      <h3>{t.name}</h3>
                      <p>{t.summary}</p>
                      <strong>
                        Open <ArrowUpRight size={14} />
                      </strong>
                    </CardContent>
                  </Card>
                </Link>
              )
            })}
          </div>
        </section>
      )}
      {!!quick.length && (
        <nav aria-label="More tools to try" className="collection-quick">
          <h2>More to try</h2>
          <div>
            {quick.map((id) => (
              <Link key={id} href={"/tools/" + id + "/"}>
                <span className="tool-inline">
                  <ToolIcon id={id} />
                  {byId.get(id)?.name}
                </span>
                <ArrowUpRight size={14} />
              </Link>
            ))}
          </div>
        </nav>
      )}
      {category === "career" ? (
        <div className="empty">
          <h2>No active placements</h2>
          <p>There are no sponsored opportunities at the moment.</p>
        </div>
      ) : (
        <Catalog category={category} />
      )}
    </main>
  )
}
