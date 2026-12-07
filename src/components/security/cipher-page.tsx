"use client"
import { useEffect, useRef, useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { runTool, type Result } from "@/core"
import { BenchFrame } from "../bench-frame"
import { Segments } from "../editors/codec-workspace"
import { useLocalFile } from "../use-local-file"
import { FilePicker } from "../file-picker"
import { Input } from "../ui/input"
import { Field, FieldLabel } from "../ui/field"
import { Button } from "../ui/button"
import { Alert, AlertDescription } from "../ui/alert"
import { Card } from "../ui/card"
import { ToolInput, TextResult } from "../editors/tool-form"
import { downloadResult } from "../pdf/use-document"
export function CipherPage({ id }: { id: string }) {
  const [mode, M] = useState(id.endsWith("text") ? "Text" : "File"),
    [op, O] = useState(id.startsWith("encrypt") ? "Encrypt" : "Decrypt"),
    [s, S] = useState(""),
    [pass, P] = useState(""),
    [confirm, C] = useState(""),
    [shown, V] = useState(false),
    [result, R] = useState<Result | null>(null),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    seq = useRef(0),
    local = useLocalFile(id, "*/*", false),
    text = mode === "Text",
    encrypt = op === "Encrypt"
  useEffect(() => {
    seq.current++
    R(null)
    E("")
    B(false)
  }, [s, pass, confirm, mode, op, local.file])
  useEffect(() => {
    if (local.file) M("File")
  }, [local.file])
  useEffect(
    () => () => {
      seq.current++
    },
    [],
  )
  async function run() {
    if (busy) return
    if (encrypt && pass !== confirm) {
      E("Passwords do not match.")
      return
    }
    const n = ++seq.current
    B(true)
    E("")
    try {
      const r = await runTool(
        op.toLowerCase() + "-" + mode.toLowerCase(),
        text ? s : local.file!,
        { password: pass },
      )
      if (seq.current !== n) return
      R(r)
      if (!text) downloadResult(r.value, r.mime, r.filename)
    } catch (e) {
      if (seq.current === n)
        E(e instanceof Error ? e.message : "Processing failed.")
    } finally {
      if (seq.current === n) B(false)
    }
  }
  return (
    <BenchFrame
      id={id}
      status={
        error ||
        (busy
          ? "Working…"
          : result
            ? encrypt
              ? "Encrypted"
              : "Decrypted"
            : "AES-256-GCM · PBKDF2-SHA-256 · 600,000 iterations")
      }
      commands={
        <Button
          size="sm"
          disabled={busy || !pass || (!text && !local.file) || (text && !s)}
          onClick={() => void run()}
        >
          {op}
        </Button>
      }
    >
      <div className="grid content-start gap-4 p-4">
        <div className="flex flex-wrap gap-4">
          <Segments
            label="Input"
            choices={["File", "Text"]}
            value={mode}
            change={M}
          />
          <Segments
            label="Action"
            choices={["Encrypt", "Decrypt"]}
            value={op}
            change={O}
          />
        </div>
        {text ? (
          <ToolInput
            multi
            label={encrypt ? "Text to encrypt" : "Encrypted text (Base64)"}
            value={s}
            change={S}
          />
        ) : local.file ? (
          <Card className="p-3">
            <span>
              {local.file.name} · {local.file.size} bytes
            </span>
            <Button variant="outline" onClick={local.close}>
              Remove
            </Button>
          </Card>
        ) : (
          <FilePicker
            label="Open file"
            title="Drop any file"
            description="Choose a file to encrypt or an .enc file to decrypt."
            onFiles={local.load}
          />
        )}
        <div className="grid gap-3 md:grid-cols-2">
          {(encrypt ? ["Password", "Confirm password"] : ["Password"]).map(
            (v, i) => (
              <Field key={v}>
                <FieldLabel htmlFor={"cipher-pw-" + i}>{v}</FieldLabel>
                <div className="flex gap-1">
                  <Input
                    id={"cipher-pw-" + i}
                    type={shown ? "text" : "password"}
                    autoComplete="off"
                    value={i ? confirm : pass}
                    onChange={(e) => (i ? C : P)(e.target.value)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={(shown ? "Hide " : "Show ") + v.toLowerCase()}
                    onClick={() => V(!shown)}
                  >
                    {shown ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
              </Field>
            ),
          )}
        </div>
        {error && (
          <Alert>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {result &&
          (text ? (
            <>
              <TextResult
                title={encrypt ? "Encrypted (Base64)" : "Decrypted text"}
                text={String(result.value)}
              />
              <Button
                variant="outline"
                onClick={() =>
                  downloadResult(result.value, result.mime, result.filename)
                }
              >
                Save
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              onClick={() =>
                downloadResult(result.value, result.mime, result.filename)
              }
            >
              Download {result.filename}
            </Button>
          ))}
        <Card className="p-4">
          <h2>How it works</h2>
          <p>
            Web Crypto derives a key from your password with 600,000 rounds of
            PBKDF2-SHA-256. Each encryption uses a new salt and nonce.
            AES-256-GCM authenticates the contents and header. Keep the password
            separately. Losing it makes recovery impossible.
          </p>
        </Card>
      </div>
    </BenchFrame>
  )
}
