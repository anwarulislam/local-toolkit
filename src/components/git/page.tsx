import { VersionPage } from "./version-page"
import { GitCommandsPage } from "./commands-page"
import { GitAuthorPage } from "./author-page"
export function GitToolsPage({ id }: { id: string }) {
  return id.startsWith("semver-") ? (
    <VersionPage id={id} />
  ) : id === "git-commands" ? (
    <GitCommandsPage id={id} />
  ) : (
    <GitAuthorPage id={id} />
  )
}
