import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Claude",
  description:
    "Claude is Anthropic's AI, built for problem solvers. Tackle complex challenges, analyze data, write code, and think through your hardest work.",
  keywords: ["Claude", "Anthropic", "AI", "assistant", "chat"],
  authors: [{ name: "Anthropic" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "Claude",
    description: "Claude is Anthropic's AI, built for problem solvers.",
    siteName: "Claude",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Claude",
    description: "Claude is Anthropic's AI, built for problem solvers.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-theme="claude"
      data-mode="light"
      data-density="comfortable"
    >
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        style={{
          background: "var(--claude-bg-page)",
          color: "var(--claude-text-primary)",
          fontFamily: "var(--claude-font-sans)",
        }}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
