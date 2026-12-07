import { resolve } from "node:path"
export function resolveRoute(path: string, paths: Set<string>) {
  if (paths.has(path + (path.endsWith("/") ? "index.html" : "/index.html")))
    return path + (path.endsWith("/") ? "index.html" : "/index.html")
  if (paths.has(path)) return path
  return undefined
}
export async function startPreview(port = 4173) {
  const root = resolve("out")
  if (!(await Bun.file(resolve(root, "index.html")).exists()))
    throw new Error("Build the static site first with bun run build.")
  const paths = new Set<string>()
  for await (const f of new Bun.Glob("**/*").scan({
    cwd: root,
    onlyFiles: true,
  }))
    paths.add("/" + f.replaceAll("\\", "/"))
  return Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch(req) {
      if (!["HEAD", "GET"].includes(req.method))
        return new Response(null, {
          status: 405,
          headers: { Allow: "GET, HEAD" },
        })
      let path: string
      try {
        path = decodeURIComponent(new URL(req.url).pathname)
      } catch {
        return new Response(null, { status: 400 })
      }
      const match = resolveRoute(path, paths)
      const file = Bun.file(root + (match ?? "/404.html"))
      return new Response(req.method === "HEAD" ? null : file, {
        status: match ? 200 : 404,
        headers: { "Content-Type": file.type },
      })
    },
  })
}
if (import.meta.main) {
  const server = await startPreview(Number(Bun.env.PORT ?? 4173))
  console.info("Static preview at", server.url.href)
}
