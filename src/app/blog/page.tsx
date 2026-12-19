import Link from "next/link"
import { readPosts } from "@/lib/blog.utils"
import { USER } from "@/data/user.data"

export const dynamic = "force-static"

export const metadata = {
  title: "Blog | Yagyaraj",
  description:
    "Thoughts on software engineering, web development, and building products.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Blog | Yagyaraj",
    description:
      "Thoughts on software engineering, web development, and building products.",
    url: "https://yagyaraj.com/blog",
    siteName: "Yagyaraj",
    images: [
      {
        url: "https://yagyaraj.com/api/og", // Default site OG or specific blog OG
        width: 1200,
        height: 630,
        alt: "Blog | Yagyaraj",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    creator: `@${USER.xHandle ?? USER.username}`,
    title: "Blog | Yagyaraj",
    description:
      "Thoughts on software engineering, web development, and building products.",
    images: ["https://yagyaraj.com/api/og"],
  },
}

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
})

export default async function BlogIndexPage() {
  const posts = await readPosts()

  return (
    <main id="content" tabIndex={-1} className="outline-none">
      <h1 className="mb-8 font-medium">Writing</h1>
      <ul className="space-y-4">
        {posts.map(({ slug, metadata }) => (
          <li key={slug} className="flex items-baseline justify-between gap-4">
            <Link href={`/blog/${slug}`} prefetch={false} className="link">
              {metadata.title}
            </Link>
            {metadata.date && (
              <time
                dateTime={metadata.date}
                className="shrink-0 text-[13px] text-(--color-text-secondary) tabular-nums"
              >
                {dateFormat.format(new Date(metadata.date))}
              </time>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}
