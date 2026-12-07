import { HashPage } from "./hash-page"
import { RedactorPage } from "./redactor-page"
import { PassphrasePage } from "./passphrase-page"
export function PrivacyPage({ id }: { id: string }) {
  return id === "hash-generator" ? (
    <HashPage id={id} />
  ) : id === "text-redactor" ? (
    <RedactorPage id={id} />
  ) : (
    <PassphrasePage id={id} />
  )
}
