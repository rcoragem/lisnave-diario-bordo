import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Diário do Técnico",
  description: "Diário do Técnico",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-PT" className={`${inter.variable} h-full`}>
      <body className={`${inter.className} min-h-full flex flex-col bg-slate-50 antialiased`}>
        {children}
      </body>
    </html>
  );
}
