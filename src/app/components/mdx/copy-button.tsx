"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { cn } from "@/lib/utils"

export function CopyButton({
  content,
  label,
}: {
  content: string
  label?: string
}) {
  const [isCopied, setIsCopied] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(content)
    setIsCopied(true)
    setTimeout(() => {
      setIsCopied(false)
    }, 2000)
  }

  return (
    <button
      onClick={copy}
      className={cn(
        "-mr-1.5 inline-flex items-center gap-1.5 p-1.5 hover:text-(--color-text-primary)",
        isCopied && "text-(--color-text-primary)"
      )}
      aria-label="Copy code"
    >
      {isCopied ? (
        <Check className="size-3.5" />
      ) : (
        <Copy className="size-3.5" />
      )}
      {label ? (
        <span className="text-xs font-medium">
          {isCopied ? "Copied" : label}
        </span>
      ) : null}
    </button>
  )
}
