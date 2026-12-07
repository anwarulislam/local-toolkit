import { createStore, set, get, delMany, clear } from "idb-keyval"
const store = () => createStore("local-toolkit-recent", "copies")
let db: ReturnType<typeof store> | undefined
const useStore = () => (db ??= store())
export const storeCopy = (key: string, file: File) => set(key, file, useStore())
export const readCopy = (key: string) => get<File>(key, useStore())
export const removeCopies = (keys: string[]) => delMany(keys, useStore())
export const eraseCopies = () => clear(useStore())
export const copyKey = (f: { key: string; at: number }) =>
  JSON.stringify([f.key, f.at])
