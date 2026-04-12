import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nansen Alpha Executor | Smart Money Intelligence Dashboard",
  description: "Autonomous smart money discovery, coordination detection, 8-factor risk scoring, and trade execution across 28 endpoints",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#0a0e1a] text-[#e0e6f0] font-mono">
        <nav className="border-b border-[#1a2240] bg-[#0a0e1a]/90 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-[1600px] mx-auto px-4 h-12 flex items-center justify-between">
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-[#00ff88] shadow-[0_0_8px_rgba(0,255,136,0.5)]" />
                <span className="text-[#00ff88] font-bold text-sm tracking-wider">NANSEN</span>
                <span className="text-[#4488ff] text-xs opacity-70">ALPHA EXECUTOR</span>
                <span className="text-[#cc44ff] text-[10px] px-1.5 py-0.5 rounded border border-[#cc44ff]/20 bg-[#cc44ff]/5">v2</span>
              </Link>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] animate-pulse" />
                <span className="text-[#00ff88]/80">52 CALLS</span>
              </span>
              <span className="text-[#e0e6f0]/20">|</span>
              <span className="text-[#4488ff]/60">15 endpoints</span>
              <span className="text-[#e0e6f0]/20">|</span>
              <span className="text-[#e0e6f0]/40">Solana + Base</span>
              <span className="text-[#e0e6f0]/20">|</span>
              <span className="text-[#cc44ff]/50">nansen-cli v1.27</span>
            </div>
          </div>
        </nav>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
