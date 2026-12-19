import { blogData } from "./data"
import { resolvePostOgImage } from "@/lib/og-image"
import { USER } from "@/data/user.data"
import { getPostMetadata } from "@/lib/mdx-utils"
import { Metadata } from "next"
import { Callout } from "@/app/components/mdx/callout"
import { FAQ } from "@/app/components/mdx/faq"
import { Aside } from "@/app/components/mdx/aside"
import { Annotation } from "@/app/components/mdx/annotation"
import { Columns, ColumnRight } from "@/app/components/mdx/columns"
import { Note, InlineNote } from "@/app/components/mdx/note"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const postMetadata = getPostMetadata(slug)

  if (!postMetadata) {
    return {
      title: "Post not found",
    }
  }

  const {
    title,
    summary,
    author = "Yagyaraj",
    tags = [],
    ogImage = "",
  } = postMetadata
  const ogImageUrl = resolvePostOgImage(ogImage, slug)

  return {
    title: `${title} | Yagyaraj`,
    description: summary || `${title} - Blog post by ${author}`,
    alternates: { canonical: `/blog/${slug}` },
    authors: [{ name: author }],
    keywords: tags,
    openGraph: {
      title: `${title} | Yagyaraj`,
      description: summary || `${title} - Blog post by ${author}`,
      url: `/blog/${slug}`,
      siteName: "Yagyaraj",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      locale: "en_US",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      creator: `@${USER.xHandle ?? USER.username}`,
      title: `${title} | Yagyaraj`,
      description: summary || `${title} - Blog post by ${author}`,
      images: [ogImageUrl],
    },
  }
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const { default: Post } = await import(`@/content/${slug}.mdx`)

  const postMetadata = getPostMetadata(slug)
  const publishDate = postMetadata?.date
    ? new Date(postMetadata.date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : new Date().toLocaleDateString()

  const postUrl = `${USER.website}/blog/${slug}`
  const blogPostingJsonLd = postMetadata
    ? {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: postMetadata.title,
        ...(postMetadata.summary ? { description: postMetadata.summary } : {}),
        ...(postMetadata.date ? { datePublished: postMetadata.date } : {}),
        ...(postMetadata.lastUpdated || postMetadata.date
          ? { dateModified: postMetadata.lastUpdated ?? postMetadata.date }
          : {}),
        author: {
          "@type": "Person",
          name: postMetadata.author || `${USER.firstName} ${USER.lastName}`,
          url: USER.website,
        },
        url: postUrl,
        mainEntityOfPage: { "@type": "WebPage", "@id": postUrl },
        image: resolvePostOgImage(postMetadata.ogImage, slug),
      }
    : null

  return (
    <main id="content" tabIndex={-1} className="outline-none">
      {blogPostingJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(blogPostingJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <h1 className="text-2xl leading-snug font-medium text-balance">
        {postMetadata?.title}
      </h1>
      <p className="mt-2 mb-10 text-[13px] text-(--color-text-secondary)">
        {publishDate}
      </p>

      <article className="[&>br]:hidden">
        <Post
          components={{
            Callout,
            FAQ,
            Aside,
            Annotation,
            Columns,
            ColumnRight,
            Note,
            InlineNote,
          }}
        />
      </article>
    </main>
  )
}

export function generateStaticParams() {
  return blogData.map((slug) => ({ slug }))
}

export const dynamicParams = false
