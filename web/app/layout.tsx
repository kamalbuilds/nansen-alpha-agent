import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Nansen Alpha Agent | Smart Money Intelligence",
  description: "AI-powered cross-chain smart money convergence detection and trade signal generation",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0a0e1a] text-[#e0e6f0]">
        <nav className="border-b border-[#1a2240] bg-[#0a0e1a]/90 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-[1600px] mx-auto px-4 h-12 flex items-center justify-between">
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center gap-2">
                <span className="text-[#00ff88] font-mono font-bold text-sm tracking-wider">NANSEN</span>
                <span className="text-[#4488ff] font-mono text-xs opacity-70">ALPHA</span>
              </Link>
              <div className="flex gap-4 text-xs font-mono">
                <Link href="/" className="text-[#e0e6f0]/70 hover:text-[#00ff88] transition-colors">
                  Dashboard
                </Link>
                <Link href="/syndicates" className="text-[#e0e6f0]/70 hover:text-[#00ff88] transition-colors">
                  Syndicates
                </Link>
                <Link href="/accuracy" className="text-[#e0e6f0]/70 hover:text-[#00ff88] transition-colors">
                  Accuracy
                </Link>
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] animate-pulse" />
                <span className="text-[#00ff88]/80">LIVE</span>
              </span>
              <span className="text-[#e0e6f0]/40">8 chains</span>
              <span className="text-[#e0e6f0]/40">|</span>
              <span className="text-[#e0e6f0]/40">AI: claude-sonnet-4</span>
            </div>
          </div>
        </nav>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
