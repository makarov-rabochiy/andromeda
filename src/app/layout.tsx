import type { Metadata, Viewport } from "next";
import { Manrope, Unbounded, JetBrains_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

// Все три шрифта variable: указываем weight "variable" (полная ось весов)
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["cyrillic", "latin"],
  weight: "variable",
});

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["cyrillic", "latin"],
  weight: "variable",
});

const jbmono = JetBrains_Mono({
  variable: "--font-jbmono",
  subsets: ["cyrillic", "latin"],
  weight: "variable",
});

export const metadata: Metadata = {
  title: "АНДРОМЕДА — мостик корабля",
  description:
    "Кокпит командировок: воронка контрагентов, канбан, план поездок по дням, финансы, отчёты в PDF/Excel, отправка отчётов почтой.",
  icons: { icon: "/andromeda.svg" },
};

export const viewport: Viewport = {
  themeColor: "#050509",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru" className="dark" suppressHydrationWarning>
      <body className={`${manrope.variable} ${unbounded.variable} ${jbmono.variable} antialiased bg-background text-foreground`}>
        {children}
        <Analytics />
        <Toaster />
      </body>
    </html>
  );
}
