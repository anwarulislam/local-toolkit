import { LibraryPage } from "@/components/library"
export const metadata = {
  title: "favorites",
  robots: { index: false, follow: false },
}
export default function Page() {
  return <LibraryPage kind="favorites" />
}
