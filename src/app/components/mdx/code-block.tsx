import { format } from "prettier/standalone"
import parserBabel from "prettier/plugins/babel"
import parserEstree from "prettier/plugins/estree"
import parserHtml from "prettier/plugins/html"
import parserCss from "prettier/plugins/postcss"
import parserTypescript from "prettier/plugins/typescript"
import parserYaml from "prettier/plugins/yaml"
import { Fragment, isValidElement, type ReactNode } from "react"
import { bundledLanguages, codeToTokens, type BundledLanguage } from "shiki"
import { cn } from "@/lib/utils"
import { CopyButton } from "./copy-button"

type Diff = {
  additions?: number[]
  deletions?: number[]
}

async function formatCode(code: string, lang: string) {
  try {
    const parserMap: Record<string, string> = {
      javascript: "babel",
      js: "babel",
      jsx: "babel",
      typescript: "typescript",
      ts: "typescript",
      tsx: "typescript",
      css: "css",
      scss: "css",
      less: "css",
      html: "html",
      json: "json",
      yaml: "yaml",
      yml: "yaml",
      markdown: "markdown",
      md: "markdown",
      mdx: "markdown",
    }

    const parser = parserMap[lang.toLowerCase()]
    if (!parser) return code

    return await format(code, {
      parser,
      plugins: [
        parserBabel,
        parserEstree,
        parserHtml,
        parserCss,
        parserTypescript,
        parserYaml,
      ],
      semi: true,
      singleQuote: false,
    })
  } catch {
    // Fallback to original code if formatting fails
    return code
  }
}

export async function CodeBlock({
  children,
  diff,
  highlight,
}: {
  children?: ReactNode
  diff?: Diff
  highlight?: number[]
}) {
  if (
    !isValidElement<{ children: string; className?: string }>(children) ||
    typeof children.props.children !== "string"
  ) {
    return <pre>{children}</pre>
  }

  const lang = children.props.className?.replace(/^language-/, "") ?? ""
  const code = await formatCode(children.props.children, lang)
  const { tokens } = await codeToTokens(code.trim(), {
    lang: Object.hasOwn(bundledLanguages, lang)
      ? (lang as BundledLanguage)
      : "text",
    themes: { light: "github-light-default", dark: "andromeeda" },
    defaultColor: false,
  })

  return (
    <div
      className={cn(
        "my-6 overflow-hidden border border-(--color-border)",
        diff && "-ml-4 pl-4"
      )}
    >
      <div className="flex items-center justify-between border-b border-(--color-border) px-4 py-1.5 text-[11px] tracking-wider text-(--color-text-secondary) uppercase">
        <span>{lang}</span>
        <CopyButton content={code} />
      </div>
      <pre
        className={cn(
          "shiki relative overflow-x-auto p-4 text-[13px] leading-6",
          "font-['ui-monospace','SFMono-Regular','Menlo','Monaco','Consolas','Liberation_Mono','Courier_New','monospace']",
          diff && "border-gray-70 border-l"
        )}
      >
        {tokens.map((line, index) => {
          const content = line.map((token, i) => (
            <span key={i} style={token.htmlStyle}>
              {token.content}
            </span>
          ))
          if (!diff && !highlight) {
            return (
              <Fragment key={index}>
                {index > 0 ? "\n" : null}
                {content}
              </Fragment>
            )
          }
          const isHighlighted = highlight?.includes(index) ?? false
          const isAddition = diff?.additions?.includes(index) ?? false
          const isDeletion = diff?.deletions?.includes(index) ?? false
          return (
            <span
              className={cn(
                "relative -mx-4 block min-h-[21px] px-4",
                (isAddition || isHighlighted) && "bg-blue-500/10",
                isDeletion && "bg-red-500/10"
              )}
              key={index}
            >
              {(isAddition || isDeletion) && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute -left-[20px] block w-[20px] border-r pl-[6px] select-none",
                    isAddition &&
                      "border-blue-500/20 bg-blue-500/10 text-blue-400",
                    isDeletion && "border-red-500/20 bg-red-500/10 text-red-400"
                  )}
                >
                  {isAddition ? "+" : "-"}
                </span>
              )}
              {content}
            </span>
          )
        })}
      </pre>
    </div>
  )
}
