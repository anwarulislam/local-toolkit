"use client"
import { useEditorModel } from "../editors/use-editor-model"
import { BenchFrame } from "../bench-frame"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Alert, AlertDescription } from "../ui/alert"
import { Textarea } from "../ui/textarea"
import { Badge } from "../ui/badge"
import { TextResult } from "../editors/tool-form"
import { Field, FieldLabel } from "../ui/field"
import { runTool } from "@/core"
const names: Record<string, string> = {
  iss: "Issuer",
  sub: "Subject",
  aud: "Audience",
  exp: "Expiration",
  nbf: "Not before",
  iat: "Issued at",
  jti: "Token ID",
}
export function JwtInspectPage({ id }: { id: string }) {
  const { source, change, o, update, job, status } = useEditorModel(id),
    v = job.result ? JSON.parse(String(job.result.value)) : null
  return (
    <BenchFrame id={id} status={status}>
      <div className="grid content-start gap-3 p-4">
        <Alert>
          <AlertDescription>
            Decoding does not verify the signature. Check the signature and
            claims on your server before trusting a token.
          </AlertDescription>
        </Alert>
        <Card className="p-4">
          <div className="flex justify-between">
            <FieldLabel htmlFor="jwt-source">Encoded token</FieldLabel>
            <Button
              variant="outline"
              onClick={async () => {
                const r = await runTool(
                  "jwt-generator",
                  JSON.stringify({
                    sub: "1234567890",
                    name: "Ada Lovelace",
                    role: "admin",
                    iat: 1759572800,
                    exp: 1917339200,
                  }),
                )
                change(String(r.value))
              }}
            >
              Sample
            </Button>
          </div>
          <Textarea
            id="jwt-source"
            aria-label="JWT"
            value={source}
            onChange={(e) => change(e.target.value)}
            spellCheck={false}
          />
        </Card>
        {job.error && source && <p role="alert">{job.error}</p>}
        <div className="grid gap-3 md:grid-cols-2">
          <TextResult
            title="Header"
            text={v ? JSON.stringify(v.header, null, 2) : "–"}
          />
          <TextResult
            title="Payload"
            text={v ? JSON.stringify(v.payload, null, 2) : "–"}
          />
        </div>
        {v && (
          <>
            <Card className="p-4">
              <h2>Claims</h2>
              {typeof v.payload.exp === "number" && (
                <Badge>
                  {v.payload.exp * 1000 > Date.now()
                    ? "not expired"
                    : "expired"}
                </Badge>
              )}
              <dl>
                {Object.entries(v.payload).map(([k, val]) => (
                  <div className="flex flex-wrap gap-4 border-b py-1" key={k}>
                    <dt>
                      {k} {names[k]}
                    </dt>
                    <dd>
                      {["iat", "exp", "nbf"].includes(k) &&
                      typeof val === "number"
                        ? new Date(val * 1000).toLocaleString()
                        : typeof val === "object"
                          ? JSON.stringify(val)
                          : String(val)}
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
            <TextResult title="Signature" text={v.signature} />
            {String(v.header.alg).startsWith("HS") && (
              <Field>
                <FieldLabel htmlFor="jwt-secret">
                  Verify with shared secret ({v.header.alg})
                </FieldLabel>
                <Input
                  type="password"
                  autoComplete="off"
                  id="jwt-secret"
                  value={String(o.secret)}
                  onChange={(e) => update("secret", e.target.value)}
                />
                {!!o.secret && <span>Signature {v.verified}</span>}
              </Field>
            )}
          </>
        )}
      </div>
    </BenchFrame>
  )
}
