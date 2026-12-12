import type { Metadata } from "next";
import { DM_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { Chrome } from "@/components/Chrome";

const serif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
});

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rangmanch studio · Episode 01",
  description:
    "Four fictional experts debate Uttar Pradesh. AI-generated commentary. Not an election advertisement.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${serif.variable} ${sans.variable} font-serif-display antialiased min-h-screen`}>
        <Chrome>{children}</Chrome>
      </body>
    </html>
  );
}
