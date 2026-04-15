"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-slate-100 text-slate-800 border-slate-200",
  prepared: "bg-blue-100 text-blue-800 border-blue-200",
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  emailed: "bg-sky-100 text-sky-800 border-sky-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  cancelled: "bg-zinc-100 text-zinc-800 border-zinc-200",
}

interface CertificateStatusBadgeProps {
  status?: string | null
  className?: string
  size?: "default" | "sm"
}

export function CertificateStatusBadge({ status, className, size = "default" }: CertificateStatusBadgeProps) {
  const normalized = (status || "draft").toLowerCase()
  const styles = STATUS_STYLES[normalized] || STATUS_STYLES.draft
  const label = normalized
    .split("-")
    .map((chunk) => chunk.charAt(0).toUpperCase() + chunk.slice(1))
    .join(" ")

  return (
    <Badge
      variant="outline"
      className={cn(
        "border text-xs font-medium",
        size === "sm" ? "px-2 py-0.5" : "px-3 py-1",
        styles,
        className,
      )}
    >
      {label}
    </Badge>
  )
}
