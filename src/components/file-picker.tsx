"use client"
import { useEffect, useState, useRef, useId } from "react"
import { FileUp, ImagePlus } from "lucide-react"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "./ui/empty"
import { Input } from "./ui/input"
import { Button } from "./ui/button"
import { Kbd, KbdGroup } from "./ui/kbd"
export function FilePicker({
  label,
  title,
  description,
  accept = "",
  multiple = false,
  image = false,
  onFiles,
  children,
}: {
  label: string
  title: string
  description: string
  accept?: string
  multiple?: boolean
  image?: boolean
  onFiles: (files: File[]) => void
  children?: React.ReactNode
}) {
  const descriptionId = useId()
  const ref = useRef<HTMLInputElement>(null),
    Icon = image ? ImagePlus : FileUp
  return (
    <Empty
      className="border bg-muted/30"
      role="group"
      aria-label={title}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onFiles(Array.from(e.dataTransfer.files))
      }}
    >
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription id={descriptionId}>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <div className="flex flex-wrap justify-center gap-2">
          <Input
            ref={ref}
            type="file"
            hidden
            multiple={multiple}
            accept={accept || undefined}
            aria-label={label}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? [])
              e.target.value = ""
              if (files.length) onFiles(files)
            }}
          />
          <Button
            data-choose-files
            aria-describedby={descriptionId}
            type="button"
            variant="outline"
            onClick={() => ref.current?.click()}
          >
            {multiple ? "Choose files" : "Choose file"}
          </Button>
          {children}
        </div>
      </EmptyContent>
    </Empty>
  )
}
export function Shortcut({ letter }: { letter: string }) {
  const [modifier, setModifier] = useState("Ctrl")
  useEffect(() => {
    if (/Mac|iPhone|iPad/i.test(navigator.platform)) setModifier("⌘")
  }, [])
  return (
    <KbdGroup aria-hidden="true" className="shortcut">
      <Kbd>{modifier}</Kbd>
      <Kbd>{letter}</Kbd>
    </KbdGroup>
  )
}
