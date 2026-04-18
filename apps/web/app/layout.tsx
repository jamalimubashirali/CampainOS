import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampaignOS — Intelligence-Led Campaign Operations",
  description:
    "Autonomous multi-agent AI marketing platform. Research. Strategize. Create. Publish. Learn. Across every channel.",
  keywords: [
    "AI marketing",
    "campaign automation",
    "agentic AI",
    "marketing platform",
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* Inter — App UI body + headings */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-ink-deep antialiased">{children}</body>
    </html>
  );
}
