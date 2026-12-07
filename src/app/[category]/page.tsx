import { collections } from "@/catalog"
import { Catalog } from "@/components/catalog"
import { notFound } from "next/navigation"
export const dynamicParams = false
export const generateStaticParams = () =>
  collections.map((c) => ({ category: c.id }))
type Props = { params: Promise<{ category: string }> }
export async function generateMetadata({ params }: Props) {
  const { category } = await params
  return { title: collections.find((c) => c.id === category)?.name }
}
export default async function Page({ params }: Props) {
  const { category } = await params
  const c = collections.find((x) => x.id === category)
  if (!c) notFound()
  return (
    <main id="main">
      <section className="hero compact">
        <p className="eyebrow">TOOL LIBRARY / COLLECTION</p>
        <h1>
          {c.name}
          <span>.</span>
        </h1>
        <p>
          {category === "career"
            ? "Career opportunities and approved partner placements."
            : c.ids.length + " catalog entries in this collection."}
        </p>
      </section>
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
