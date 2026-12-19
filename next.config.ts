import bundleAnalyzer from "@next/bundle-analyzer"
import createMDX from "@next/mdx"
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  reactStrictMode: false,
  // Configure `pageExtensions` to include markdown and MDX files
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],

  experimental: {
    cssChunking: true,
    optimizeCss: true,
    optimizePackageImports: [
      "@radix-ui/react-tooltip", // Optimizes Radix primitive barrel files
      "shiki",
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ]
  },
  // Short links (temporary redirects so targets can change)
  async redirects() {
    return [
      ...[
        { source: "/cv", destination: "https://ggl.link/frontend" },
        {
          source: "/github",
          destination: "https://www.github.com/yagyaraj234",
        },
        { source: "/x", destination: "https://x.com/heyraj__" },
        {
          source: "/linkedin",
          destination: "https://www.linkedin.com/in/yagyaraj234",
        },
        { source: "/notic", destination: "https://notic.yagyaraj.com" },
        { source: "/ghostnote", destination: "https://ghostnote.yagyaraj.com" },
        { source: "/trevyn", destination: "https://trevyn.dev" },
        { source: "/postdock", destination: "https://postdock.yagyaraj.com" },
        { source: "/helix", destination: "https://helix.trevyn.dev" },
        { source: "/slides", destination: "https://slides.yagyaraj.com" },
        { source: "/collab", destination: "https://collab.yagyaraj.com" },
      ].map((r) => ({ ...r, permanent: false })),
      // Old "Recent writings" link on the homepage pointed here (404).
      { source: "/writings", destination: "/blog", permanent: true },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "performance.shopify.com",
      },
      {
        protocol: "https",
        hostname: "developer.chrome.com",
      },
      {
        protocol: "https",
        hostname: "cf-assets.www.cloudflare.com",
      },
    ],
  },
}

const withMDX = createMDX({
  extension: /\.(md|mdx)$/,
})

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
})

// Merge MDX config with Next.js config
export default withBundleAnalyzer(withMDX(nextConfig))
