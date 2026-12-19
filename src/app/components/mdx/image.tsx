"use client"

import { X } from "lucide-react"
import Image from "next/image"
import { useState, type ImgHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

type MdxImageProps = ImgHTMLAttributes<HTMLImageElement>

const DEFAULT_WIDTH = 1200
const DEFAULT_HEIGHT = 675

function toNumber(value: string | number | undefined): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined
  }

  if (typeof value === "string") {
    const parsed = Number.parseInt(value, 10)
    return Number.isFinite(parsed) ? parsed : undefined
  }

  return undefined
}

export function MdxImage({ alt, className, ...props }: MdxImageProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const src = typeof props.src === "string" ? props.src : ""
  const width = toNumber(props.width) ?? DEFAULT_WIDTH
  const height = toNumber(props.height) ?? DEFAULT_HEIGHT

  return (
    <>
      <button
        type="button"
        className="block w-full cursor-zoom-in"
        onClick={() => setIsOpen(true)}
        aria-label={
          alt ? `Open image fullscreen: ${alt}` : "Open image fullscreen"
        }
      >
        <Image
          {...props}
          src={src}
          overrideSrc={src}
          unoptimized={!src.startsWith("/") || src.endsWith(".gif")}
          sizes={props.sizes ?? "(max-width: 576px) calc(100vw - 40px), 536px"}
          alt={alt ?? ""}
          width={width}
          height={height}
          loading={props.loading ?? "lazy"}
          decoding={props.decoding ?? "async"}
          className={cn("h-auto w-full rounded-lg select-none", className)}
          style={{ width: "100%", height: "auto", ...props.style }}
        />
      </button>

      {isOpen ? (
        <dialog
          ref={(dialog) => dialog?.showModal()}
          aria-label={alt || "Fullscreen image"}
          className="fixed inset-0 m-auto h-dvh max-h-none w-full max-w-none items-center justify-center bg-transparent p-4 backdrop:bg-black/85 open:flex"
          onClose={() => setIsOpen(false)}
          onClick={(event) => event.currentTarget.close()}
        >
          <button
            type="button"
            className="absolute top-4 right-4 z-10 inline-flex size-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition hover:bg-black/80"
            aria-label="Close fullscreen image"
          >
            <X className="size-5" />
          </button>
          <Image
            {...props}
            src={src}
            unoptimized
            alt={alt ?? ""}
            width={width}
            height={height}
            loading="eager"
            decoding="async"
            className="max-h-[90dvh] w-[90vw] rounded-lg object-contain shadow-2xl motion-safe:transition motion-safe:duration-200 md:w-[80vw] starting:scale-90 starting:opacity-0"
            onClick={(event) => event.stopPropagation()}
          />
        </dialog>
      ) : null}
    </>
  )
}
