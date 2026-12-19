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
        . I work on the engine that turns apps built in its low-code studio into
        production React and Next.js code. Lately that has meant a one-click
        Angular-to-React migration and getting studio previews down from 12
        seconds to about 2.
      </p>

      <p>
        Before that I was the founding engineer at{" "}
        <a href="https://rava.ai" className="link">
          Rava AI
        </a>
        , where I took the product from zero to production across frontend,
        backend, infrastructure and the AI pieces in between.
      </p>

      <p>
        On the side I build things.{" "}
        <Link href="/trevyn" className="link">
          Trevyn
        </Link>{" "}
        reviews pull requests with the whole codebase in context and applies
        fixes in one click.{" "}
        <Link href="/postdock" className="link">
          Postdock
        </Link>{" "}
        is a self-hosted social scheduler that AI agents can post through over
        MCP. The rest is in the{" "}
        <Link href="/lab" className="link">
          lab
        </Link>
        , and I{" "}
        <Link href="/blog" className="link">
          write
        </Link>{" "}
        about React and web performance.
      </p>

      <p>
        Say hi at{" "}
        <a href="mailto:hey@yagyaraj.com" className="link">
          hey@yagyaraj.com
        </a>
        .
      </p>
    </main>
  )
}
