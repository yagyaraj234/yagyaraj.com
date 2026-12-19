import type { Metadata } from "next"
import { USER } from "@/data/user.data"

interface Project {
  name: string
  description: string
  href?: string
  source?: string
}

const projects: Project[] = [
  {
    name: "GhostNote",
    description:
      "A private, offline teleprompter for macOS with a movable, resizable, auto-scrolling script overlay.",
    href: "https://ghostnote.yagyaraj.com",
  },
  {
    name: "Slides",
    description:
      "Turns spoken or typed ideas into editable presentation decks, then exports them as real PowerPoint files.",
    href: "https://slides.yagyaraj.com",
    source: "https://github.com/yagyaraj234/slides",
  },
  {
    name: "Trevyn",
    description:
      "Autonomous code review agents that understand a repository, find issues, propose fixes, and verify the result.",
    href: "https://trevyn.dev",
  },
  {
    name: "Postdock",
    description:
      "A self-hosted social scheduler for Instagram, LinkedIn, Threads and more, with an MCP server so AI agents can draft and schedule posts.",
    href: "https://postdock.yagyaraj.com",
  },
  {
    name: "Helix",
    description:
      "Scans completed AI-agent traces for failures, security risks, cost leaks, and performance problems.",
    href: "https://helix.trevyn.dev",
    source: "https://github.com/yagyaraj234/Helix",
  },
  {
    name: "Collab",
    description:
      "A Trello-like workspace for organizations to manage boards, tasks, due dates, and paid plans.",
    href: "https://collab.yagyaraj.com",
    source: "https://github.com/yagyaraj234/Collab",
  },
  {
    name: "Preap",
    description:
      "An AI interview practice room with live voice conversations and immediate, actionable feedback.",
  },
  {
    name: "Runza",
    description:
      "PR-aware web testing that plans and runs Playwright checks, then publishes reports and artifacts.",
    source: "https://github.com/yagyaraj234/runza",
  },
]

const title = "Lab: Things I've Built | Yagyaraj"
const description =
  "Projects built by Yagyaraj, including GhostNote, Slides, Trevyn, Postdock, Helix, Collab, Preap and Runza."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/lab" },
  openGraph: {
    title,
    description,
    url: "/lab",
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

export default function Page() {
  return (
    <main id="content" tabIndex={-1} className="outline-none">
      <h1 className="mb-8 font-medium">Lab</h1>
      <p className="mb-8 text-(--color-text-secondary)">
        Things I&apos;ve built, some useful, some just for fun.
      </p>
      <ul className="space-y-5">
        {projects.map((project) => {
          const url = project.href ?? project.source
          return (
            <li key={project.name}>
              {url ? (
                <a href={url} className="link font-medium">
                  {project.name}
                </a>
              ) : (
                <span className="font-medium">{project.name}</span>
              )}
              <p className="text-(--color-text-secondary)">
                {project.description}
              </p>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
