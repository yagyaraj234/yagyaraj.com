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
        . I work on a layer between agent-generated code and the app that
        actually goes to production. An agent can write the first version. This
        layer sits in the middle and decides what is ready to become the real
        app.
      </p>

      <p>
        Before that, I joined{" "}
        <a href="https://rava.ai" className="link">
          Rava AI
        </a>{" "}
        as the founding engineer when all that existed was an idea and a
        marketing site. I helped turn it into a product startups used for
        outreach and content, and kept the AI requests behind it running in
        production.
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
