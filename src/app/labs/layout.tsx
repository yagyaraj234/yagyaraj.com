import type { Metadata } from "next"
import { USER } from "@/data/user.data"

const title = "Lab: UI Experiments | Yagyaraj"
const description =
  "UI experiments by Yagyaraj: chat input, pricing section, animated cards and an infinite card stack."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/labs" },
  openGraph: {
    title,
    description,
    url: "/labs",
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

export default function LabsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
