"use client"
import { useEffect, useRef } from "react"
import { springValue } from "motion"
export function useSidebarSpring(collapsed: boolean) {
  const shell = useRef<HTMLDivElement>(null)
  const target = useRef<((collapsed: boolean) => void) | null>(null)
  useEffect(() => {
    const el = shell.current
    if (!el) return
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    const value = springValue<number>(248, {
      stiffness: 340,
      damping: 31,
      mass: 0.85,
      restDelta: 0.1,
    })
    const draw = (width: number) =>
      el.style.setProperty("--nav-size", width + "px")
    const stop = value.on("change", draw)
    let desired = 248
    const apply = () => {
      if (reduced.matches) {
        value.jump(desired)
        draw(desired)
      } else value.set(desired)
    }
    target.current = (small) => {
      desired = small ? 64 : 248
      apply()
    }
    draw(248)
    reduced.addEventListener("change", apply)
    return () => {
      target.current = null
      stop()
      value.destroy()
      reduced.removeEventListener("change", apply)
    }
  }, [])
  useEffect(() => target.current?.(collapsed), [collapsed])
  return shell
}
