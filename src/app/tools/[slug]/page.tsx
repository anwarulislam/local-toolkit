import { LibraryActions } from "@/components/library"
import { liveIds } from "@/core/manifest"
import { byId } from "@/catalog"
import { Workspace } from "@/components/workspace"
import { notFound } from "next/navigation"
import Link from "next/link"
export const dynamicParams = false
export const generateStaticParams = () => liveIds.map((slug) => ({ slug }))
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const t = byId.get((await params).slug)
  return { title: t?.name, description: t?.summary }
}
export default async function Tool({ params }: Props) {
  const { slug } = await params,
    t = byId.get(slug)
  if (!t || !liveIds.includes(slug)) notFound()
  return (
    <main id="main">
      <nav className="crumb">
        <Link href="/">Overview</Link> /{" "}
        <Link href={"/" + t.owner + "/"}>{t.owner}</Link>
      </nav>
      <header className="tool-head">
        <p className="eyebrow">LOCAL WORKSPACE</p>
        <h1>{t.name}</h1>
        <p>{t.summary}</p>
      </header>
      <LibraryActions id={slug} />
      <Workspace key={slug} id={slug} />
    </main>
  )
}
