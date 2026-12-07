import { playIds, samplePlay } from "./playground-specs"
import type { Engine } from "../types"
export type Project = typeof samplePlay
export function previewDocument(p: Project, token: string) {
  const nonce = crypto.randomUUID().replaceAll("-", ""),
    safe = (s: unknown) => JSON.stringify(s).replace(/</g, "\\u003c"),
    csp =
      "default-src 'none'; connect-src 'none'; script-src 'nonce-" +
      nonce +
      "'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; form-action 'none'; base-uri 'none'; frame-src 'none'; worker-src 'none'"
  return (
    '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    csp +
    '"><meta name="referrer" content="no-referrer"></head><body><script nonce="' +
    nonce +
    '">' +
    `(()=>{const source=${safe(p)}, token=${safe(token)}, nonce=document.currentScript.nonce;let n=0;const send=(level,args)=>{if(n++>=200)return;const text=args.map(v=>{try{return typeof v==="string"?v:v instanceof Error?v.message:JSON.stringify(v)??String(v)}catch{return String(v)}}).join(" ").slice(0,5000);parent.postMessage({type:"local-toolkit-console",token,level,text},"*")};for(const level of ["log","info","warn","error","debug","table"])console[level]=(...v)=>send(level,v);addEventListener("error",e=>send("error",[e.message]));addEventListener("unhandledrejection",e=>send("error",[e.reason]));const style=document.createElement("style");style.textContent=source.css;document.head.append(style);const template=document.createElement("template");template.innerHTML=source.html;for(const tag of template.content.querySelectorAll('base,meta[http-equiv],iframe,object,embed'))tag.remove();document.body.prepend(template.content);addEventListener("click",e=>{if(e.target.closest?.("a[href]"))e.preventDefault()},true);const script=document.createElement("script");script.nonce=nonce;script.textContent=source.js;document.body.append(script)})()` +
    "</script></body></html>"
  )
}
export const runPlay: Engine = (input, o, id) => {
  const p: Project = {
      html: String(o.html),
      css: String(o.css),
      js: String(o.js),
    },
    key = (["html", "css", "js"] as const)[playIds.indexOf(id)]
  if (input !== "") p[key] = String(input)
  return {
    value: previewDocument(p, "standalone"),
    filename: "playground.html",
    mime: "text/html",
  }
}
