"use client"

import { useEffect, useRef } from "react"
import { annotate } from "rough-notation"
import type {
  RoughAnnotation,
  RoughAnnotationType,
} from "rough-notation/lib/model"

export function Annotation({
  children,
  type,
  color = "#30A46C",
}: {
  children: React.ReactNode
  type: RoughAnnotationType
  color?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    let annotation: RoughAnnotation | undefined
    let timeout: number | undefined
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      timeout = window.setTimeout(() => {
        annotation = annotate(element, {
          type,
          color,
          animate: !window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches,
        })
        annotation.show()
      }, 1000)
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      window.clearTimeout(timeout)
      annotation?.remove()
    }
  }, [type, color])

  return <span ref={ref}>{children}</span>
}
