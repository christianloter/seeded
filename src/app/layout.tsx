import type { Metadata } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "The Decrease.",
    template: "%s · The Decrease.",
  },
  description:
    "Less of me. More of Him. A ministry of devotionals, Scripture studies, and resources rooted in John 3:30.",
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    type: "website",
    siteName: "The Decrease.",
    title: "The Decrease.",
    description:
      "Less of me. More of Him. Devotionals, Scripture, and discipleship resources.",
    images: [{ url: "/images/hero.jpg", width: 1600, height: 900 }],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
