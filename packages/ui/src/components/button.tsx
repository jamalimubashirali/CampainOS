import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../index";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-voltage/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-voltage text-white shadow-sm hover:bg-voltage-hover hover:shadow-md hover:shadow-voltage/20",
        destructive: "bg-alert text-white shadow-sm hover:bg-alert/90",
        outline:
          "border border-voltage/20 bg-transparent text-platinum hover:border-voltage/40 hover:bg-ink-surface",
        secondary:
          "bg-ink-surface text-platinum shadow-sm hover:bg-ink-surface/80 border border-voltage/10",
        ghost: "text-muted-text hover:bg-ink-surface hover:text-platinum",
        link: "text-voltage underline-offset-4 hover:underline",
        gold: "bg-gold text-ink font-semibold shadow-sm hover:bg-gold/90 hover:shadow-md hover:shadow-gold/20",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-12 rounded-lg px-8 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
