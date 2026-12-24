import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/components/MotionProvider";

const cormorant = Cormorant_Garamond({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const dmSans = DM_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "The Royal Family Restaurant | Royal Family Lounge & Bar · Palghar",
  description:
    "Experience Royal. Experience Taste. Elegant North Indian fine dining, lounge & bar in Palghar West, powered by OMBRIX QR Table Ordering & Hospitality OS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${dmSans.variable} scroll-smooth antialiased`}
    >
      <body className="min-h-screen bg-[#171615] text-[#F5F0E8] font-sans selection:bg-[#C5A46D] selection:text-[#171615]">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
