import {
  Children,
  isValidElement,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react"

function headingText(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) =>
      isValidElement<{ children?: ReactNode; alt?: string }>(child)
        ? headingText(child.props.children ?? child.props.alt)
        : String(child)
    )
    .join("")
}

export function Heading({
  level: Tag,
  id,
  children,
  ...props
}: ComponentPropsWithoutRef<"h1"> & { level: "h1" | "h2" | "h3" }) {
  const anchor =
    id ??
    headingText(children)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
  return (
    <Tag id={anchor || undefined} {...props}>
      {children}
    </Tag>
  )
}
