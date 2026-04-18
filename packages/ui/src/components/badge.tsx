import * as React from "react";
import { cn } from "../index";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "success"
    | "warning"
    | "destructive"
    | "gold"
    | "outline";
}

const badgeVariants: Record<string, string> = {
  default: "bg-voltage/15 text-voltage border-voltage/20",
  success: "bg-signal/15 text-signal border-signal/20",
  warning: "bg-amber/15 text-amber border-amber/20",
  destructive: "bg-alert/15 text-alert border-alert/20",
  gold: "bg-gold/15 text-gold border-gold/20",
  outline: "bg-transparent text-muted-text border-voltage/15",
};

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
          badgeVariants[variant],
          className,
        )}
        {...props}
      />
    );
  },
);
Badge.displayName = "Badge";

export { Badge };
