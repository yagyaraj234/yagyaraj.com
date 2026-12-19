import Link from "next/link"
import ThemeButton from "./theme-button"

export interface NavItem {
  name: string
  link: string
}

export const navItems: NavItem[] = [
  {
    name: "Home",
    link: "/classic",
  },
  {
    name: "Writings",
    link: "/blog",
  },
  {
    name: "Lab",
    link: "/lab",
  },
]

export const Navbar = () => {
  return (
    <header className="flex w-full items-center justify-end pt-4 max-sm:mb-8">
      <nav
        className="flex items-center gap-1 rounded-full border border-(--color-border) bg-(--color-bg-secondary)/60 p-1 backdrop-blur-sm"
        aria-label="Primary navigation"
      >
        <div className="flex">
          {navItems.map((item: NavItem) => {
            const isRouteActive = item.link === "/classic"

            return (
              <Link
                key={item.link}
                href={item.link}
                aria-current={isRouteActive ? "page" : undefined}
                className={`relative grid h-8 place-items-center rounded-full px-2.5 text-center text-xs whitespace-nowrap transition-[color,transform] duration-150 ease-out active:scale-[0.97] ${isRouteActive ? "text-gray-900 dark:text-white" : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"}`}
              >
                {isRouteActive && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full bg-white shadow-sm dark:bg-zinc-800"
                  />
                )}
                <span className="relative">{item.name}</span>
              </Link>
            )
          })}
        </div>
        <Link
          href="/"
          prefetch={false}
          className="grid h-8 place-items-center rounded-full px-2.5 text-xs whitespace-nowrap text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        >
          New site →
        </Link>
        <ThemeButton />
      </nav>
    </header>
  )
}
