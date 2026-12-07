import { LibraryPage } from "@/components/library"
export const metadata = {
  title: "settings",
  robots: { index: false, follow: false },
}
export default function Page() {
  return <LibraryPage kind="settings" />
}
