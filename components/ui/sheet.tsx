"use client"

import * as React from "react"
import * as SheetPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/* shadcn/ui Sheet (Radix Dialog underneath), bottom side only, in Canary's card
   style: the phone version of the waitlist dialog. It shares Dialog's Root, so
   one open state drives either. */
export const Sheet = SheetPrimitive.Root
export const SheetClose = SheetPrimitive.Close

export function SheetContent({ className, children, ...props }: React.ComponentProps<typeof SheetPrimitive.Content>) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-[var(--overlay)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
      <SheetPrimitive.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col overflow-y-auto overscroll-contain rounded-t-[24px] border-t border-border bg-card px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-dialog outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom data-[state=open]:duration-300 data-[state=closed]:duration-200 motion-reduce:animate-none",
          className,
        )}
        {...props}
      >
        <span aria-hidden className="mx-auto mb-5 h-1 w-10 shrink-0 rounded-full bg-border" />
        {children}
        <SheetPrimitive.Close className="absolute right-4 top-6 grid size-11 place-items-center rounded-[10px] border border-border text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <XIcon className="size-5" />
          <span className="sr-only">Close</span>
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}

export function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return <SheetPrimitive.Title className={cn("pr-10 text-[24px] font-medium leading-tight tracking-[-0.02em] text-foreground", className)} {...props} />
}

export function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return <SheetPrimitive.Description className={cn("mt-2 text-[15px] leading-[1.5] text-muted-foreground", className)} {...props} />
}
