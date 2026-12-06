
import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-md border border-[#13285A]/25 bg-white px-3 py-2 text-sm text-[#13285A] font-medium shadow-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-semibold file:text-[#13285A] placeholder:text-[#13285A]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A12] focus-visible:border-[#FF5A12] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-[#EAE4D9] disabled:text-[#13285A]/60 disabled:border-[#13285A]/15",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }

    