import type { Spec } from "../types"
export const playIds = [
    "html-playground",
    "css-playground",
    "javascript-playground",
  ],
  langs = ["HTML", "CSS", "JavaScript"]
export const samplePlay = {
  html: '<main class="card">\n  <h1>Hello, playground</h1>\n  <p>Edit the source and watch this preview update.</p>\n  <button id="try">Click me</button>\n  <p id="count"></p>\n</main>',
  css: "body { font: 16px system-ui; padding: 32px; background: #f4f0e8; }\n.card { background: white; padding: 24px; max-width: 420px; border: 2px solid #151515; box-shadow: 6px 6px 0 #151515; }\nbutton { font: inherit; padding: 8px 16px; background: #ffd84d; cursor: pointer; }",
  js: 'let clicks = 0;\ndocument.querySelector("#try")?.addEventListener("click", () => {\n  document.querySelector("#count").textContent = "Clicks: " + ++clicks;\n  console.log("Clicks:", clicks);\n});',
}
export const playSpecs: Spec[] = playIds.map((id) => ({
  id,
  input: "text",
  accept: "",
  fields: Object.entries(samplePlay).map(([key, initial]) => ({
    key,
    initial,
    label: key.toUpperCase(),
    type: "text",
  })),
}))
