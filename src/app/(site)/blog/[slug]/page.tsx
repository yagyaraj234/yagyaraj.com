import type { Metadata } from "next"
import { cache } from "react"
import { USER } from "@/data/user.data"
import { getAllPostSlugs, getPostMetadata } from "@/lib/mdx-utils"
import { resolvePostOgImage } from "@/lib/og-image"

const getArticle = cache((slug: string) => {
  const post = getPostMetadata(slug)
  if (!post) return null
  return { ...post, ogImage: resolvePostOgImage(post.ogImage, slug) }
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const postMetadata = getArticle(slug)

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
    ogImage: ogImageUrl,
  } = postMetadata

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

  const postMetadata = getArticle(slug)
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
        image: postMetadata.ogImage,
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
        <Post />
      </article>
    </main>
  )
}

export function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }))
}

export const dynamicParams = false
