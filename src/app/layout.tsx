import type { Metadata } from "next";
import { DM_Sans, Noto_Sans_Devanagari, Source_Serif_4 } from "next/font/google";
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

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-devanagari",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "रंगमंच · कड़ी 01 · न्यूज़ रूम",
  description:
    "चार काल्पनिक विशेषज्ञ हिंदी में उत्तर प्रदेश पर बहस करते हैं। एआई-निर्मित टिप्पणी। चुनाव विज्ञापन नहीं।",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi">
      <body className={`${serif.variable} ${sans.variable} ${devanagari.variable} font-devanagari antialiased min-h-screen`}>
        <Chrome>{children}</Chrome>
      </body>
    </html>
  );
}
