import type { Metadata } from "next"
import "./globals.css"
import { Geist } from "next/font/google"
import { cn } from "@/lib/utils"
import { ThemeProvider } from "@/app/components/theme-provider"
import { Analytics } from "@vercel/analytics/next"
import Footer from "@/app/components/footer"
import { USER } from "@/data/user.data"
import UmamiAnalytics from "@/app/components/analytics/umami"
import { Navbar } from "@/app/components/navbar"

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
})

// Page metadata
const siteTitle = `${USER.displayName} | ${USER.jobTitle}`
const siteDescription = USER.bio

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  metadataBase: new URL(USER.website),
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: USER.website,
    siteName: `${USER.displayName} Portfolio`,
    images: [
      {
        url: USER.ogImage,
        width: 1200,
        height: 630,
        alt: siteTitle,
      },
    ],
    locale: "en_IN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    creator: `@${USER.xHandle ?? USER.username}`,
    images: [USER.ogImage],
  },
  alternates: {
    canonical: USER.website,
    types: {
      "application/rss+xml": `${USER.website}/rss.xml`,
    },
  },
  keywords: USER.keywords,
  other: {
    "article:modified_time": USER.lastUpdated,
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="theme-color" content="#0f172a" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body
        className={cn(
          geist.variable,
          "min-h-screen bg-(--background) font-sans text-[15px] leading-relaxed text-(--color-text-primary) antialiased selection:bg-zinc-700 selection:text-white"
        )}
        suppressHydrationWarning
      >
        <UmamiAnalytics />
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-(--background) focus:px-3 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "WebSite",
                name: `${USER.displayName} Portfolio`,
                url: USER.website,
                description: USER.bio,
                author: {
                  "@type": "Person",
                  name: `${USER.firstName} ${USER.lastName}`,
                  url: USER.website,
                  jobTitle: USER.jobTitle,
                  image: `${USER.website}${USER.avatar}`,
                  sameAs: [
                    `https://github.com/${USER.username}`,
                    `https://linkedin.com/in/${USER.username}`,
                    `https://x.com/${USER.xHandle ?? USER.username}`,
                  ],
                },
                dateCreated: USER.dateCreated,
                dateModified: USER.lastUpdated,
              }),
            }}
          />
          <div className="mx-auto w-full max-w-xl px-5">
            <Navbar />
            {children}
            <Footer />
          </div>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}
