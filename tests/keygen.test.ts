import { test, expect } from "bun:test"
import { runTool } from "../src/core"
import { keyTypes } from "../src/core/engines/keygen-specs"
import { mkdtemp, rm, chmod } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
test("exported OpenSSH keys derive the same public key, including RSA and ECDSA", async () => {
  const dir = await mkdtemp(join(tmpdir(), "toolkit-key-format-"))
  try {
    for (const type of [
      keyTypes[0],
      "RSA 2048",
      "ECDSA P-256",
      "ECDSA P-384",
    ]) {
      const r = await runTool("ssh-key-generator", "", {
          type,
          comment: "local fixture",
        }),
        set = JSON.parse(String(r.value))
      expect(set.PEM.private).toStartWith("-----BEGIN PRIVATE KEY-----")
      expect(JSON.parse(set.JWK.private).d).toBeTruthy()
      const ssh = Bun.which("ssh-keygen")
      if (ssh) {
        const path = join(dir, set.OpenSSH.privName)
        await Bun.write(path, set.OpenSSH.private)
        await chmod(path, 0o600)
        const p = Bun.spawnSync([ssh, "-y", "-f", path])
        expect(p.exitCode).toBe(0)
        expect(p.stdout.toString().trim().split(" ").slice(0, 2)).toEqual(
          set.OpenSSH.public.split(" ").slice(0, 2),
        )
      }
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
