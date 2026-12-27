import Link from "next/link"

export default function Home() {
  return (
    <main id="content" tabIndex={-1} className="space-y-5 outline-none">
      <h1 className="sr-only">Yagyaraj Lodhi, software engineer</h1>

      <p>
        I&apos;m Yagyaraj, a software engineer at{" "}
        <a href="https://wavemaker.com" className="link">
          WaveMaker
        </a>
        . I work on the trust layer that keeps AI-generated code predictable
        before it ships, and rebuilt studio previews in the browser to replace
        expensive per-user containers and turn slow hard reloads into live
        updates.
      </p>

      <p>
        Before that, I joined{" "}
        <a href="https://rava.ai" className="link">
          Rava AI
        </a>{" "}
        as the founding engineer when all that existed was an idea and a
        marketing site. I worked on turning rough inputs and spreadsheets into
        outreach campaigns, and keeping thousands of daily AI requests fast,
        billed, and within limits.
      </p>

      <p>
        On the side, I built{" "}
        <a href="/trevyn" className="link">
          Trevyn
        </a>{" "}
        (PR reviews with full codebase context and one-click fixes) and{" "}
        <a href="/postdock" className="link">
          Postdock
        </a>{" "}
        (a self-hosted social scheduler that AI agents can post through over
        MCP). The rest is in the{" "}
        <Link href="/lab" className="link">
          lab
        </Link>
        , and I{" "}
        <Link href="/blog" className="link">
          write
        </Link>{" "}
        about what I run into.
      </p>

      <p>
        I like working wherever the problem sits and figuring out why something
        broke when it shouldn&apos;t have. Outside work, I travel, hit the gym,
        and run. Say hi at{" "}
        <a href="mailto:hey@yagyaraj.com" className="link">
          hey@yagyaraj.com
        </a>
        .
      </p>
    </main>
  )
}
