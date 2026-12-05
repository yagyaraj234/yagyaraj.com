import { NextConfig } from "next"
import createMDX from "@next/mdx"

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
  // Short links (temporary redirects so targets can change)
  async redirects() {
    return [
      { source: "/cv", destination: "https://ggl.link/frontend" },
      { source: "/github", destination: "https://www.github.com/yagyaraj234" },
      { source: "/x", destination: "https://www.x.com/yagyaraj234" },
      {
        source: "/linkedin",
        destination: "https://www.linkedin.com/in/yagyaraj234",
      },
      { source: "/notic", destination: "https://notic.yagyaraj.com" },
      { source: "/ghostnote", destination: "https://ghostnote.yagyaraj.com" },
      { source: "/trevyn", destination: "https://trevyn.dev" },
      { source: "/helix", destination: "https://helix.trevyn.dev" },
      { source: "/slides", destination: "https://slides.yagyaraj.com" },
      { source: "/collab", destination: "https://collab.yagyaraj.com" },
    ].map((r) => ({ ...r, permanent: false }))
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

const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
})

// Merge MDX config with Next.js config
export default withBundleAnalyzer(withMDX(nextConfig))
