export function Aside({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <details open className="group my-6 border-l border-(--color-border) pl-4">
      <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
        <span className="mr-2 inline-block text-(--color-text-secondary) transition-transform group-open:rotate-90">
          ›
        </span>
        {label}
      </summary>
      <div className="text-(--color-text-secondary) [&>p:last-child]:mb-0">
        {children}
      </div>
    </details>
  )
}
