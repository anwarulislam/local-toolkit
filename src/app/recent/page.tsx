import { LibraryPage } from "@/components/library"
export const metadata = {
  title: "recent",
  robots: { index: false, follow: false },
}
export default function Page() {
  return <LibraryPage kind="recent" />
}
