import { select, type Spec } from "../types"
export const requestIds = [
    "http-client",
    "curl-converter",
    "curl-generator",
    "fetch-generator",
    "axios-generator",
    "httpie-generator",
  ],
  languages = [
    "cURL",
    "fetch",
    "Axios",
    "HTTPie",
    "Python",
    "Node.js",
    "Go",
    "PHP",
  ],
  methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"],
  bodyModes = ["No body", "JSON", "Text", "Form"]
export type HeaderRow = { name: string; value: string; enabled: boolean }
export type RequestModel = {
  method: string
  url: string
  headers: HeaderRow[]
  mode: string
  body: string
}
export const initialRequest: RequestModel = {
  method: "GET",
  url: "https://httpbin.org/get?hello=world",
  headers: [{ name: "Accept", value: "application/json", enabled: true }],
  mode: "No body",
  body: "",
}
export const requestSpecs: Spec[] = requestIds.map((id, i) => ({
  id,
  input: "text",
  accept: "text/plain",
  fields: [
    select("language", "Language", languages, languages[Math.max(i - 2, 0)]),
    select("action", "Action", ["Generate code", "Send"]),
    select("syntax", "Input syntax", ["Request JSON", "cURL"]),
  ],
}))
