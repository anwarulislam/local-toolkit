export const metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
}
import Link from "next/link"
export default function NotFound() {
  return (
    <main id="main" className="p-10">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <Link href="/" className="underline">
        Browse the toolkit
      </Link>
    </main>
  )
}
