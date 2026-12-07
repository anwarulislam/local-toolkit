import { ReferencePage } from "./reference-page"
import { MimePage } from "./mime-page"
import { UnicodePage } from "./unicode-page"
export function ReferenceRoutes({ id }: { id: string }) {
  return id === "mime-lookup" ? (
    <MimePage id={id} />
  ) : id === "unicode-inspector" ? (
    <UnicodePage id={id} />
  ) : (
    <ReferencePage id={id} />
  )
}
