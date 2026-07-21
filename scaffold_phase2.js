const fs = require('fs');
const path = require('path');

// Step 16: Frontend Pages
const pages = ['login', 'dashboard', 'portfolio', 'transactions', 'audit', 'settings', 'agent'];
pages.forEach(p => {
  const dir = path.join('.', 'apps/frontend/app', p);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'page.tsx'), `
export default function ${p.charAt(0).toUpperCase() + p.slice(1)}Page() {
  return <div>${p.charAt(0).toUpperCase() + p.slice(1)} Page Skeleton</div>;
}
  `.trim() + '\n');
});

// Update Landing Page
fs.writeFileSync(path.join('.', 'apps/frontend/app/page.tsx'), `
export default function LandingPage() {
  return <div>Landing Page Skeleton</div>;
}
`.trim() + '\n');

// Step 17: Wallet Integration Providers
const componentsDir = path.join('.', 'apps/frontend/components');
fs.mkdirSync(componentsDir, { recursive: true });
fs.writeFileSync(path.join(componentsDir, 'providers.tsx'), `
'use client';
import * as React from 'react';
import { RainbowKitProvider, getDefaultConfig } from '@rainbow-me/rainbowkit';
import { mainnet, sepolia, base, baseSepolia } from 'wagmi/chains';
import { WagmiProvider } from 'wagmi';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import '@rainbow-me/rainbowkit/styles.css';

const config = getDefaultConfig({
  appName: 'KeeperHub AI Agent',
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'YOUR_PROJECT_ID',
  chains: [mainnet, sepolia, base, baseSepolia],
  ssr: true,
});

const queryClient = new QueryClient();

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider>
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
`.trim() + '\n');

// Update Root Layout for RainbowKit ConnectButton
fs.writeFileSync(path.join('.', 'apps/frontend/app/layout.tsx'), `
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
`.trim() + '\n');

// Step 18: Backend Logging (Pino)
const backendUtils = path.join('.', 'apps/backend/src/utils');
const backendMiddlewares = path.join('.', 'apps/backend/src/middleware');
fs.mkdirSync(backendUtils, { recursive: true });
fs.mkdirSync(backendMiddlewares, { recursive: true });

fs.writeFileSync(path.join(backendUtils, 'logger.ts'), `
import pino from 'pino';
export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV !== 'production' ? { target: 'pino-pretty' } : undefined,
});
`.trim() + '\n');

fs.writeFileSync(path.join(backendMiddlewares, 'loggerMiddleware.ts'), `
import pinoHttp from 'pino-http';
import { logger } from '../utils/logger';

export const loggerMiddleware = pinoHttp({
  logger,
  customLogLevel: function (req, res, err) {
    if (res.statusCode >= 500 || err) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
  serializers: {
    req: (req) => ({
      method: req.method,
      url: req.url,
    }),
    res: (res) => ({
      statusCode: res.statusCode,
    }),
  }
});
`.trim() + '\n');

// Step 19: API Versioning
const backendRoutesV1 = path.join('.', 'apps/backend/src/routes/v1');
fs.mkdirSync(backendRoutesV1, { recursive: true });
fs.writeFileSync(path.join(backendRoutesV1, 'index.ts'), `
import { Router } from 'express';
export const v1Routes = Router();
v1Routes.get('/health', (req, res) => res.json({ status: 'ok', version: 'v1' }));
`.trim() + '\n');

const backendSrc = path.join('.', 'apps/backend/src');
fs.writeFileSync(path.join(backendSrc, 'index.ts'), `
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { loggerMiddleware } from './middleware/loggerMiddleware';
import { v1Routes } from './routes/v1';

const app = express();

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json());
app.use(loggerMiddleware);

app.use('/api/v1', v1Routes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(\`Backend running on port \${PORT}\`);
});
`.trim() + '\n');

console.log('Scaffolding for Steps 16, 17, 18, 19 complete!');
