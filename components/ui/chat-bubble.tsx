import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * shadcn-style chat bubble. `sent` uses the theme accent (follows Settings > Appearance), `received` a soft
 * neutral surface. The corner next to the sender's avatar is squared off, like WhatsApp's tail.
 */
const chatBubbleVariants = cva(
  "relative w-fit max-w-full overflow-hidden break-words text-sm shadow-sm transition-shadow",
  {
    variants: {
      variant: {
        sent: "bg-sky-600 text-white rounded-2xl rounded-se-sm",
        received: "bg-gray-100 text-gray-900 rounded-2xl rounded-ss-sm",
      },
      media: {
        false: "px-3 py-2",
        true: "p-1",
      },
    },
    defaultVariants: { variant: "received", media: false },
  }
)

export interface ChatBubbleProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof chatBubbleVariants> {}

const ChatBubble = React.forwardRef<HTMLDivElement, ChatBubbleProps>(({ className, variant, media, ...props }, ref) => (
  <div ref={ref} className={cn(chatBubbleVariants({ variant, media }), className)} {...props} />
))
ChatBubble.displayName = "ChatBubble"

export { ChatBubble, chatBubbleVariants }
