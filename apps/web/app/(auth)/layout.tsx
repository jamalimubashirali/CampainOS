import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In — CampaignOS",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-deep">
      {/* Radial glow behind the auth card */}
      <div className="pointer-events-none fixed left-1/2 top-1/3 -translate-x-1/2 h-[400px] w-[500px] rounded-full bg-voltage/5 blur-[100px]" />
      {children}
    </div>
  );
}
