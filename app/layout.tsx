import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Ridgefolk — Outdoor gear for the trail",
  description:
    "Explore backpacks, tents, trail shoes and outdoor gear. An independent portfolio shop with simulated payments.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
