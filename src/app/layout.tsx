import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SAM — UP System Student Organization Repository & Operations",
  description:
    "Secure Project, Partnership, and Institutional Repository Management System for UP System Student Organizations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
