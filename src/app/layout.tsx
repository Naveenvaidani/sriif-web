import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

const figtree = Plus_Jakarta_Sans({ variable: "--font-figtree", subsets: ["latin"], display: "swap" });
const anton = Bricolage_Grotesque({ variable: "--font-anton", subsets: ["latin"], weight: ["600", "800"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "SRIIF – Sri Ramachandra Innovation Incubation Foundation", template: "%s · SRIIF" },
  description: "Startup incubation at Sri Ramachandra Institute of Higher Education and Research, Chennai: workspace, mentors, labs, hospital access and funding support.",
  icons: { icon: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/img/logo-sm.png` },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} ${anton.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-brand focus:shadow-lg">Skip to main content</a>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
