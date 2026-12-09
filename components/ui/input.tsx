import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

/** Shared field look, also used for textareas and selects that aren't <Input>. */
const inputClass =
  "w-full min-w-0 rounded-xl border-2 border-input bg-card px-3.5 text-[15px] text-foreground transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-subtle-foreground hover:border-foreground/40 focus-visible:border-edge focus-visible:shadow-hard-sm disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:shadow-[3px_3px_0_0_var(--destructive)]"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(inputClass, "h-11", className)}
      {...props}
    />
  )
}

export { Input, inputClass }
