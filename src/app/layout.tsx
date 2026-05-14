import type { Metadata } from "next";
import { Inter } from "next/font/google"
import "./globals.css";
import 'katex/dist/katex.min.css';
import { Sidebar } from "@/components/layout/Sidebar";
import StoreInitializer from "@/components/StoreInitializer";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI Masterclass Dashboard",
  description: "Privacy-first LMS for AI Engineering",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased flex h-screen bg-white`}>
        <StoreInitializer />
        <Sidebar />
        <main className="flex-1 overflow-y-auto bg-slate-50/30">
          {children}
        </main>
      </body>
    </html>
  );
}
