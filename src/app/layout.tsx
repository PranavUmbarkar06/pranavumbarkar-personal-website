import type { Metadata, Viewport } from "next";
import { Comic_Neue, Lilita_One, Racing_Sans_One } from "next/font/google";
import "./globals.css";

const lilita = Lilita_One({
  variable: "--font-lilita",
  weight: "400",
  subsets: ["latin"],
});

// racing-style display face for the "Pranav's Paddock" heading
const racing = Racing_Sans_One({
  variable: "--font-race",
  weight: "400",
  subsets: ["latin"],
});

const comic = Comic_Neue({
  variable: "--font-comic",
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "🏁 Pranav's Paddock", template: "%s · 🏁 Pranav's Paddock" },
  description: "Pick a world: treks, projects, internships and clicks.",
};

export const viewport: Viewport = {
  themeColor: "#0f151d",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${lilita.variable} ${racing.variable} ${comic.variable} h-full antialiased`}>
      <body>{children}</body>
    </html>
  );
}
