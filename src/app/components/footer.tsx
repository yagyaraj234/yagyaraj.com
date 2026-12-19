import Link from "next/link"

export default function Footer() {
  return (
    <footer className="pt-14 pb-16">
      <nav
        aria-label="Site links"
        className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] tracking-wider text-(--color-text-secondary) uppercase [&>a:hover]:text-(--color-text-primary)"
      >
        <Link href="/blog">Writing</Link>
        <Link href="/lab">Lab</Link>
        <a href="/resume">Resume</a>
        <a href="/github">GitHub</a>
        <a href="/linkedin">LinkedIn</a>
        <a href="/x">X</a>
        <a href="mailto:hey@yagyaraj.com">Email</a>
        <Link href="/classic" prefetch={false}>
          Classic
        </Link>
      </nav>
    </footer>
  )
}
