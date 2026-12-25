import type { Metadata } from "next";
import { Cinzel, Cinzel_Decorative, Cormorant_Garamond, UnifrakturCook } from "next/font/google";
import "./globals.css";

const blackletter = UnifrakturCook({ subsets: ["latin"], weight: "700", variable: "--font-blackletter" });
const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel" });
const cinzelDecorative = Cinzel_Decorative({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-cinzel-decorative" });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-cormorant" });

export const metadata: Metadata = {
  title: "The Inner Circle — Private Membership",
  description: "A private space for the people who belong.",
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${blackletter.variable} ${cinzel.variable} ${cinzelDecorative.variable} ${cormorant.variable}`}>
        {children}
      </body>
    </html>
  );
}