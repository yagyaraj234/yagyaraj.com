import { cn } from "@/lib/utils"

interface FAQItem {
  question: string
  answer: string
}

interface FAQProps {
  items: FAQItem[]
  className?: string
}

export function FAQ({ items, className }: FAQProps) {
  return (
    <div className={cn("my-6 divide-y divide-(--color-border)", className)}>
      {items.map((item) => (
        <details key={item.question} className="group py-3">
          <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
            <span className="mr-2 inline-block text-(--color-text-secondary) transition-transform group-open:rotate-90">
              ›
            </span>
            {item.question}
          </summary>
          <p className="mt-2 text-(--color-text-secondary)">{item.answer}</p>
        </details>
      ))}
    </div>
  )
}
