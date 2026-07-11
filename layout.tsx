import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Screen — Candidate Match Scanner",
  description: "Rank resumes and GitHub profiles against a job description.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
