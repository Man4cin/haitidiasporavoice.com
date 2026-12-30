import type { Metadata } from "next";
import { Cormorant_Garamond, Oswald, Great_Vibes } from "next/font/google";
import "./globals.css";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-script",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Haiti Diaspora Voice — Echoes Beyond the Frame",
  description:
    "Educating, awakening, and inspiring Haitians and the global Black diaspora through history, culture, and revolutionary legacy.",
  metadataBase: new URL("https://haitidiasporavoice.com"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${oswald.variable} ${cormorant.variable} ${greatVibes.variable}`}
    >
      <body className="bg-[#120b09] text-[#efe5d5] antialiased overflow-hidden selection:bg-[#b8925a]/40 selection:text-[#fff5e4]">
        {children}
      </body>
    </html>
  );
}
