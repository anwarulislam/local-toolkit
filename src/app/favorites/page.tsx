import { pageMetadata } from "@/core/site"
import { LibraryPage } from "@/components/library"
export const metadata = pageMetadata("/favorites/")
export default function Page() {
  return <LibraryPage kind="favorites" />
}
