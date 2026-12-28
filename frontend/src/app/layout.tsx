import type { Metadata } from "next";
import { Bodoni_Moda, Inter } from "next/font/google";
import { KitBehavior } from "@/components/ui/kit-behavior";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { themeScript } from "@/lib/theme-script";
import { rootMetadata } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-bodoni",
  display: "swap",
});

export const metadata: Metadata = rootMetadata;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="royal"
      className={`${inter.variable} ${bodoni.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: themeScript }}
          suppressHydrationWarning
        />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
        <KitBehavior />
      </body>
    </html>
  );
}
