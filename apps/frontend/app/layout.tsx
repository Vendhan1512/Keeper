import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { ConnectButton } from '@rainbow-me/rainbowkit';

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = { title: "KeeperHub AI Agent" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <nav className="flex justify-between items-center p-4 border-b">
            <h1 className="text-xl font-bold">KeeperHub</h1>
            <ConnectButton />
          </nav>
          <main className="p-4">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
