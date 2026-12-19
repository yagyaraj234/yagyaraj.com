import { Children, isValidElement, type ComponentProps } from "react"
import Link from "next/link"
import type { MDXComponents } from "mdx/types"
import { Annotation } from "@/app/components/mdx/annotation"
import { InlineNote, Note } from "@/app/components/mdx/note"
import { CodeBlock } from "@/app/components/mdx/code-block"
import { OrderedList } from "@/app/components/OrderedList"
import {
  ScrollGroup,
  ScrollFigure,
  ScrollGroupSection,
} from "@/app/components/mdx/scroll-group"
import { FullWidth } from "@/app/components/mdx/full-width"
import { Columns, ColumnRight } from "@/app/components/mdx/columns"
import { Heading } from "@/app/components/mdx/heading"
import { SkipLink } from "@/app/components/mdx/skip-link"
import { Wide } from "@/app/components/mdx/Wide"
import { Aside } from "@/app/components/mdx/aside"
import { Callout } from "@/app/components/mdx/callout"
import { FAQ } from "@/app/components/mdx/faq"
import { MdxImage } from "@/app/components/mdx/image"
import { cn } from "@/lib/utils"

function MarkdownImage(props: ComponentProps<"img">) {
  return (
    <figure className="my-4 flex flex-col items-center justify-center">
      <MdxImage {...props} className="select-none" />
      {props.alt ? (
        <figcaption className="mt-2 text-[13px] text-(--color-text-secondary)">
          {props.alt}
        </figcaption>
      ) : null}
    </figure>
  )
}

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
    h1: (props) => (
      <Heading
        level="h1"
        className="mt-10 mb-4 text-xl font-medium"
        {...props}
      />
    ),
    h2: (props) => (
      <Heading
        level="h2"
        className="mt-10 mb-3 text-lg font-medium"
        {...props}
      />
    ),
    h3: (props) => (
      <Heading level="h3" className="mt-8 mb-2 font-medium" {...props} />
    ),
    p: (props) => {
      // <figure> is invalid inside <p>; MDX wraps standalone images in a <p>.
      const hasImage = Children.toArray(props.children).some(
        (child) => isValidElement(child) && child.type === MarkdownImage
      )
      const Tag = hasImage ? "div" : "p"
      return <Tag className="my-5" {...props} />
    },
    strong: (props) => <strong className="font-medium" {...props} />,
    blockquote: (props) => (
      <blockquote
        className="my-5 border-l border-(--color-border) pl-4 text-(--color-text-secondary)"
        {...props}
      />
    ),
    code: (props) => <code className="inline-code" {...props} />,
    pre: CodeBlock,
    ul: (props) => (
      <ul className="my-5 ml-5 list-outside list-disc space-y-2" {...props} />
    ),
    ol: OrderedList,
    img: MarkdownImage,
    hr: () => <hr className="my-10 border-(--color-border)" />,
    a: ({ href, ...props }) => {
      const isExternal = href?.startsWith("http")
      if (isExternal) {
        return (
          <a
            className="link"
            href={href}
            target="_blank"
            rel="noreferrer"
            {...props}
          />
        )
      }
      return <Link href={href} className="link" {...props} />
    },
    InlineNote,
    Note,
    Annotation,
    Callout,
    FAQ,
    ProblemStatement: (props) => {
      return (
        <div className="my-6 border border-(--color-border) px-4 py-3">
          <p className="mb-2 text-[11px] tracking-wider text-(--color-text-secondary) uppercase">
            Problem
          </p>
          {props.children}
        </div>
      )
    },
    Aside,
    SmallOnly: ({ className, ...props }) => (
      <div className={cn("lg:hidden", className)} {...props} />
    ),
    FullWidth,
    ScrollGroup,
    ScrollGroupSection,
    ScrollFigure,
    Columns,
    ColumnRight,
    SkipLink,
    Wide,
  }
}
