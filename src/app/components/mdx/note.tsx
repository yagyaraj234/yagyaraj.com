export function InlineNote({ children }: { children: React.ReactNode }) {
  return <div className="my-5">{children}</div>
}

export function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-3 text-[13px] text-(--color-text-secondary)" data-note>
      <span className="font-medium">Note: </span>
      {children}
    </div>
  )
}
