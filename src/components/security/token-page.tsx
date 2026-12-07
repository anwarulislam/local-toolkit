import { TotpPage } from "./totp-page"
import { JwtSignPage } from "./jwt-sign-page"
import { JwtInspectPage } from "./jwt-inspect-page"
export function TokenPage({ id }: { id: string }) {
  return id === "totp-generator" ? (
    <TotpPage id={id} />
  ) : id === "jwt-generator" ? (
    <JwtSignPage id={id} />
  ) : (
    <JwtInspectPage id={id} />
  )
}
