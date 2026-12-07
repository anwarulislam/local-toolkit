import { liveIds } from "@/core/manifest"
import { byId } from "@/catalog"
import { Workspace } from "@/components/workspace"
import { notFound } from "next/navigation"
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
  return <Workspace key={slug} id={slug} />
}
