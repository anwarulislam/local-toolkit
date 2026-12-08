import { pageMetadata } from "@/core/site"
import { LibraryPage } from "@/components/library"
export const metadata = pageMetadata("/recent/")
export default function Page() {
  return <LibraryPage kind="recent" />
}
