import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DineDesk — Order • Dine • Enjoy",
  description: "A thoughtful Tamil Nadu dining and ordering experience.",
  icons: { icon: "/brand/dinedesk-icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
