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

const OG_IMAGE_URL = "https://royalhotal.vercel.app/og-image.jpg";

export const metadata: Metadata = {
  metadataBase: new URL("https://royalhotal.vercel.app"),
  title: "The Royal Family Restaurant | Royal Family Lounge & Bar · Palghar",
  description:
    "Experience Royal. Experience Taste. Discover our dining experience, menu and smart table ordering.",
  openGraph: {
    title: "The Royal Family Restaurant | Royal Family Lounge & Bar",
    description:
      "Experience Royal. Experience Taste. Discover our dining experience, menu and smart table ordering.",
    url: "https://royalhotal.vercel.app/",
    siteName: "The Royal Family Restaurant",
    type: "website",
    images: [
      {
        url: OG_IMAGE_URL,
        secureUrl: OG_IMAGE_URL,
        type: "image/jpeg",
        width: 1200,
        height: 630,
        alt: "The Royal Family Restaurant | Royal Family Lounge & Bar",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Royal Family Restaurant | Royal Family Lounge & Bar",
    description:
      "Experience Royal. Experience Taste. Discover our dining experience, menu and smart table ordering.",
    images: [OG_IMAGE_URL],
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
      className={`${cormorant.variable} ${dmSans.variable} scroll-smooth antialiased`}
    >
      <body className="min-h-screen bg-[#171615] text-[#F5F0E8] font-sans selection:bg-[#C5A46D] selection:text-[#171615]">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
