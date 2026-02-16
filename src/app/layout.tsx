import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Deep Research - Powered by Neon and Inngest",
  description:
    "AI-powered deep research tool showcasing Neon's semantic search and Inngest's durable execution and step functions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-neon-bg text-neon-text-primary">{children}</body>
    </html>
  );
}
