import type { Metadata, Viewport } from "next";
import { Manrope, Unbounded, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

// Все три шрифта — variable: weight указываем диапазоном, иначе next/font падает на проде
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["cyrillic", "latin"],
  weight: "200 800",
});

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["cyrillic", "latin"],
  weight: "200 900",
});

const jbmono = JetBrains_Mono({
  variable: "--font-jbmono",
  subsets: ["cyrillic", "latin"],
  weight: "100 800",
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
        <Toaster />
      </body>
    </html>
  );
}
