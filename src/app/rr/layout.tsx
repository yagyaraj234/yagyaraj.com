import type { Metadata } from "next"
import { USER } from "@/data/user.data"

const title = "4-Week Study Tracker | Yagyaraj"
const description =
  "A 4-week study tracker with daily tasks across React/JS, design, AI products and communication, with progress saved in your browser."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/rr" },
  openGraph: {
    title,
    description,
    url: "/rr",
    siteName: `${USER.displayName} Portfolio`,
    images: [{ url: USER.ogImage, width: 1200, height: 630, alt: title }],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    creator: `@${USER.xHandle ?? USER.username}`,
    title,
    description,
    images: [USER.ogImage],
  },
}

export default function RRLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="content" tabIndex={-1} className="flex-1 outline-none">
      {children}
    </main>
  )
}
