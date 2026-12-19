import Link from "next/link"

interface FooterLink {
  name: string
  href: string
}

// Short links (/github, /x, /linkedin, /resume) are redirects in next.config.
const LINKS: FooterLink[] = [
  { name: "Writing", href: "/blog" },
  { name: "Lab", href: "/lab" },
  { name: "Resume", href: "/resume" },
  { name: "GitHub", href: "/github" },
  { name: "LinkedIn", href: "/linkedin" },
  { name: "X", href: "/x" },
  { name: "Email", href: "mailto:hey@yagyaraj.com" },
  { name: "Classic", href: "https://classic.yagyaraj.com" },
]

export default function Footer() {
  return (
    <footer className="pt-14 pb-16">
      <nav
        aria-label="Site links"
        className="flex flex-wrap gap-x-4 gap-y-2 text-[11px] tracking-wider uppercase"
      >
        {LINKS.map((link) => (
          <Link
            key={link.name}
            href={link.href}
            className="text-(--color-text-secondary) hover:text-(--color-text-primary)"
          >
            {link.name}
          </Link>
        ))}
      </nav>
    </footer>
  )
}
