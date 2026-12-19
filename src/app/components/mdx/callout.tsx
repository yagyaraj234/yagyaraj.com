import { cn } from "@/lib/utils"

const LABELS = {
  info: "Note",
  warning: "Warning",
  success: "Good to know",
  tip: "Tip",
} as const

type CalloutType = keyof typeof LABELS

export function Callout({
  children,
  type = "info",
  className,
}: {
  children: React.ReactNode
  type?: CalloutType
  className?: string
}) {
  return (
    <div
      className={cn(
        "my-6 border-l-2 pl-4 [&>p:first-child]:mt-0 [&>p:last-child]:mb-0",
        type === "warning"
          ? "border-(--color-text-primary)"
          : "border-(--color-border)",
        className
      )}
    >
      <p className="mb-1 text-[11px] tracking-wider text-(--color-text-secondary) uppercase">
        {LABELS[type]}
      </p>
      {children}
    </div>
  )
}
