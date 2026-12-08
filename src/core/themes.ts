export const palettes = [
  {
    id: "field",
    name: "Field Notes",
    swatches: ["#faf9f4", "#195740", "#bcfc79"],
  },
  { id: "iris", name: "Iris", swatches: ["#d4c5ff", "#522aba", "#ffab57"] },
  { id: "lagoon", name: "Lagoon", swatches: ["#a4e7dc", "#006c67", "#f1c35a"] },
  { id: "ember", name: "Ember", swatches: ["#ffd0ab", "#a03c12", "#ffd272"] },
  { id: "tide", name: "Tide", swatches: ["#bddcfe", "#2455a1", "#95e2e8"] },
  { id: "berry", name: "Berry", swatches: ["#f8c0da", "#923060", "#ffb595"] },
] as const
export type Palette = (typeof palettes)[number]["id"]
export const isPalette = (v: unknown): v is Palette =>
  palettes.some((p) => p.id === v)
export const libraryKey = "local-toolkit:library:v1",
  legacyLibraryKey = "browser-toolkit:library:v1"
// Apply the saved palette before the first paint of a static page.
export const themeBoot = `try{const d=JSON.parse(localStorage.getItem(${JSON.stringify(libraryKey)})||localStorage.getItem(${JSON.stringify(legacyLibraryKey)})||'null');const el=document.documentElement;const mode=d?.version===1?d.theme:null;if(d?.version===1&&${JSON.stringify(palettes.map((p) => p.id))}.includes(d.palette))el.dataset.palette=d.palette;el.classList.toggle('dark',mode==='dark'||(mode!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))}catch{}`
