import Link from "next/link"
import ThemeButton from "./theme-button"

export const Navbar = () => {
  return (
    <header className="flex items-center justify-between pt-10 pb-12 text-sm">
      <Link
        href="/"
        className="text-(--color-text-secondary) hover:text-(--color-text-primary)"
      >
        yagyaraj
      </Link>
      <ThemeButton />
    </header>
  )
}
