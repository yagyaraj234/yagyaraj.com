import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { getAllPostsMetadata } from "@/lib/mdx-utils"

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

type BlogItemProps = {
  title: string
  url: string
  date?: string
}

function BlogItem(props: BlogItemProps) {
  return (
    <div className="group border-t border-(--color-border) transition-colors first:border-t-0 hover:bg-neutral-50/50 dark:hover:bg-neutral-900/20">
      <Link
        href={props.url}
        prefetch={false}
        className="flex w-full cursor-pointer items-start justify-between gap-4 py-3.5 text-left"
      >
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-sm font-medium text-zinc-900 transition-colors group-hover:opacity-80 dark:text-zinc-100">
              {props.title}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {props.date && (
            <span className="upper font-mono text-xs text-neutral-500 capitalize dark:text-neutral-400">
              {props.date}
            </span>
          )}
          <ArrowUpRight className="h-3.5 w-3.5 text-neutral-500 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-neutral-400" />
        </div>
      </Link>
    </div>
  )
}

export default function BlogList() {
  const posts = getAllPostsMetadata()

  return (
    <div className="flex w-full flex-col">
      {posts.slice(0, 3).map(({ slug, title, date }) => (
        <BlogItem
          key={slug}
          title={title}
          url={`/blog/${slug}`}
          date={
            date ? dateFormat.format(new Date(date)).toLowerCase() : undefined
          }
        />
      ))}
    </div>
  )
}
