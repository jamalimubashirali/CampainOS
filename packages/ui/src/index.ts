/**
 * @campaignos/ui
 * Shadcn/ui component library with CampaignOS design tokens.
 * Dark-luxury war room aesthetic.
 */
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// ── Components ────────────────────────────────────────────────────────
export { Button, buttonVariants, type ButtonProps } from "./components/button";
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "./components/card";
export { Input, type InputProps } from "./components/input";
export { Badge, type BadgeProps } from "./components/badge";
