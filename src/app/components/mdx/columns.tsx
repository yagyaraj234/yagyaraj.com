// The narrow column stacks both sides; posts still use <Columns> / <ColumnRight>.
export function Columns({ children }: { children: React.ReactNode }) {
  return <section className="my-6">{children}</section>
}

export function ColumnRight({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>
}
