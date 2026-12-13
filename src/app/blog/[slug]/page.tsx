import { blogData } from "./data"
import { resolvePostOgImage } from "@/lib/og-image"
import { USER } from "@/data/user.data"
import { getPostMetadata } from "@/lib/mdx-utils"
import { Metadata } from "next"
import { PostTitle, PostUpdatedText } from "@/app/components/Post"
import { Callout } from "@/app/components/mdx/callout"
import { FAQ } from "@/app/components/mdx/faq"
import { Aside } from "@/app/components/mdx/aside"
import { Annotation } from "@/app/components/mdx/annotation"
import { Columns, ColumnRight } from "@/app/components/mdx/columns"
import { Note, InlineNote } from "@/app/components/mdx/note"
import { social_links } from "@/app/components/static-content"
import Link from "next/link"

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
    <main id="content" tabIndex={-1} className="mt-8 font-sans outline-none">
      {blogPostingJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(blogPostingJsonLd).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}
      <PostTitle
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-4 max-sm:text-4xl!"
      >
        {postMetadata?.title}
      </PostTitle>

      {/* <PostDescription className="mb-4 text-lg ">
        {postMetadata?.summary}
      </PostDescription> */}

      <div className="mb-12 flex flex-col text-xs font-normal text-zinc-400 sm:text-sm">
        <PostUpdatedText>Published on {publishDate}</PostUpdatedText>
      </div>

      <article className="prose prose-zinc dark:prose-invert max-w-none">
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

      <div className="flex items-center">
        {social_links?.slice(0, 4).map((link, idx) => (
          <Link
            key={idx}
            className="text-blue-500 decoration-blue-500 decoration-wavy underline-offset-4 after:mx-2 after:inline-block after:text-black after:no-underline after:content-['|'] last:after:hidden hover:underline"
            href={link.url}
            target="_blank"
            rel="noreferrer"
          >
            {link.name}
          </Link>
        ))}
      </div>
    </main>
  )
}

export function generateStaticParams() {
  return blogData.map((slug) => ({ slug }))
}

export const dynamicParams = false
