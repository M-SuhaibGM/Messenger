import { cn } from "@/lib/utils"

/** shadcn/ui Skeleton. Uses a slightly darker tone than `bg-muted` so it stays visible on white and gray pages. */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-md bg-gray-200/80", className)} {...props} />
}

export { Skeleton }
