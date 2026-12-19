import assert from "node:assert/strict"
import { test } from "node:test"
import { renderToStaticMarkup } from "react-dom/server"
import { CodeBlock } from "@/app/components/mdx/code-block"
import { Heading } from "@/app/components/mdx/heading"
import { convertHtmlToMarkdown } from "@/lib/markdown-negotiation"

test("heading links work before hydration, including formatted text", () => {
  const html = renderToStaticMarkup(
    <Heading level="h2">
      <strong>Using</strong> <code>useRef</code>
    </Heading>
  )
  assert.match(html, /<h2 id="using-useref">/)
  assert.match(
    renderToStaticMarkup(
      <Heading level="h3" id="custom">
        Title
      </Heading>
    ),
    /<h3 id="custom">/
  )
})

test("both themes share one copy of the code with original line breaks", async () => {
  const code = "const a = new Set<number>();\n\nconst b = 2;"
  const block = await CodeBlock({
    children: <code className="language-ts">{code}</code>,
  })
  const html = renderToStaticMarkup(block)
  const pre = html.match(/<pre\b[^>]*>([\s\S]*?)<\/pre>/)?.[1]
  assert.ok(pre)
  assert.match(pre, /--shiki-light:/)
  assert.match(pre, /--shiki-dark:/)
  const { markdown } = convertHtmlToMarkdown(html)
  assert.equal(markdown.split("```")[1].trim(), code)
})
