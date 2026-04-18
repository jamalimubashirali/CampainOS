import * as React from "react";
import { cn } from "../index";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-sm text-platinum",
          "placeholder:text-muted-text",
          "focus:outline-none focus:ring-2 focus:ring-voltage/40 focus:border-voltage/40",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "transition-all",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
