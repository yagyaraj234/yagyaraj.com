import assert from "node:assert/strict"
import { test } from "node:test"
import { convertHtmlToMarkdown } from "../src/lib/markdown-negotiation.ts"

const escapeHtml = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

test("keeps the hydration JSX once, with its original line breaks", () => {
  const code = [
    "export function Counter() {",
    "  const [count, setCount] = useState(0);",
    "  return <button onClick={() => setCount(count + 1)}>{count}</button>;",
    "}",
  ].join("\n")
  const html = escapeHtml(code)
  const highlighted = html
    .split("\n")
    .map((line) => "<div><span>" + line + "</span></div>")
    .join("")
  const { markdown } = convertHtmlToMarkdown(
    '<h1>Hydration</h1><pre data-markdown-language="jsx">' +
      '<template data-markdown-code="">' +
      html +
      "</template>" +
      '<div class="dark:hidden">' +
      highlighted +
      "</div>" +
      '<div class="hidden dark:block">' +
      highlighted +
      "</div></pre>"
  )
  assert.equal(markdown, "# Hydration\n\n```jsx\n" + code + "\n```")
})

test("keeps LCP preload and image markup literal, but converts a real image", () => {
  const code = [
    '<link rel="preload" as="image" href="/hero.jpg" />',
    '<img src="/hero.jpg" fetchpriority="high" alt="Hero" />',
  ].join("\n")
  const { markdown } = convertHtmlToMarkdown(
    "<pre><code>" +
      escapeHtml(code) +
      "</code></pre>" +
      '<img src="/chart.jpg" alt="Chart" />' +
      "<p>Inline <code>&lt;Card&gt;</code> still works.</p>"
  )
  assert.equal(
    markdown,
    "```\n" +
      code +
      "\n```\n\n![Chart](/chart.jpg)\n\nInline `<Card>` still works."
  )
})

test("preserves code whitespace and decodes entities only once", () => {
  const code = '  const value = "&amp; < >";  \n\n\n  // ```\n'
  const { markdown } = convertHtmlToMarkdown(
    "<pre><code>" + escapeHtml(code) + "</code></pre>"
  )
  assert.equal(markdown, "````\n" + code + "````")
})

test("keeps separate code blocks and omits empty blocks", () => {
  const { markdown } = convertHtmlToMarkdown(
    "<pre><code>first</code></pre><pre>\n</pre><pre><code>second</code></pre>"
  )
  assert.equal(markdown, "```\nfirst\n```\n\n```\nsecond\n```")
})
