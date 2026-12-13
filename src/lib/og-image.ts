import fs from "fs"
import path from "path"
import { USER } from "@/data/user.data"

/**
 * Resolve a post's og:image to a valid absolute URL.
 * Falls back to the generated /api/og/blog/<slug> image when the post has no
 * ogImage, or when ogImage points at a file under this site's /public folder
 * that does not exist.
 */
export function resolvePostOgImage(
  ogImage: string | undefined,
  slug: string
): string {
  const fallback = `${USER.website}/api/og/blog/${encodeURIComponent(slug)}`
  const value = ogImage?.trim()
  if (!value) return fallback

  let url: URL
  try {
    url = new URL(value, USER.website)
  } catch {
    return fallback
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return fallback

  const siteHost = new URL(USER.website).hostname
  if (url.hostname === siteHost || url.hostname === `www.${siteHost}`) {
    const filePath = path.join(
      process.cwd(),
      "public",
      decodeURIComponent(url.pathname)
    )
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      return fallback
    }
  }

  return url.toString()
}
