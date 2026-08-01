import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { loggerMiddleware } from './middleware/loggerMiddleware.js';
import { v1Routes } from './routes/v1.js';
import { executionRoutes } from './modules/execution/routes.js';
import { authRoutes } from './modules/auth/routes.js';
import { walletRoutes } from './modules/wallet/routes.js';
import { auditRoutes } from './modules/audit/routes.js';
import { agentRoutes } from './modules/agent/routes.js';
import { portfolioRoutes } from './modules/portfolio/routes.js';
import { notificationRoutes } from './modules/notification/routes.js';
import { analyticsRoutes } from './modules/analytics/routes.js';
import { marketRoutes } from './modules/market/routes.js';
import { strategyRoutes } from './modules/strategy/routes.js';
import { schedulerRoutes } from './modules/scheduler/routes.js';
import { websocketRoutes } from './modules/websocket/routes.js';
import { gatewayRouter } from './routes/keeperhubGateway.js';
import { AuditService } from './modules/audit/service.js';
import { authMiddleware } from './middleware/authMiddleware.js';
import { rateLimiter, requireHttps } from './middleware/security.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

// AW-3: Wallet Bootstrap Validation
const walletPath = path.join(os.homedir(), '.keeperhub', 'wallet.json');
try {
  const walletData = JSON.parse(fs.readFileSync(walletPath, 'utf8'));
  if (!walletData.subOrgId || !walletData.walletAddress || !walletData.hmacSecret) {
    console.error("FATAL: ~/.keeperhub/wallet.json is missing subOrgId, walletAddress, or hmacSecret.");
    process.exit(1);
  }
  console.log(`[Bootstrap] KeeperHub Wallet authenticated for SubOrg: ${walletData.subOrgId}`);
} catch (e) {
  console.error("FATAL: Failed to read ~/.keeperhub/wallet.json. The backend cannot start without a verified Turnkey integration.");
  process.exit(1);
}

// Initialize Audit Service early
AuditService.initialize();

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));
app.use(requireHttps);
app.use(rateLimiter);
app.use(compression());
app.use(express.json());
app.use(loggerMiddleware);

// Routes
app.use('/api/v1/auth', authRoutes);

// Protected routes
app.use('/api/v1/execution', authMiddleware, executionRoutes);
app.use('/api/v1/wallet', authMiddleware, walletRoutes);
app.use('/api/v1/audit', authMiddleware, auditRoutes);
app.use('/api/v1/agent', authMiddleware, agentRoutes);
app.use('/api/v1/portfolio', authMiddleware, portfolioRoutes);
app.use('/api/v1/notifications', authMiddleware, notificationRoutes);
app.use('/api/v1/analytics', authMiddleware, analyticsRoutes);
app.use('/api/v1/market', authMiddleware, marketRoutes);
app.use('/api/v1/strategy', authMiddleware, strategyRoutes);
app.use('/api/v1/scheduler', authMiddleware, schedulerRoutes);
app.use('/api/v1/websocket', authMiddleware, websocketRoutes);
app.use('/api/v1/keeperhub', gatewayRouter);

import { healthRoutes } from './health.js';

app.use('/health', healthRoutes);
app.use('/metrics', healthRoutes); // Point to same router which handles /metrics route
app.use('/api/v1', v1Routes);

// Error Handler must be the last middleware
import { errorHandler } from './middleware/errorHandler.js';
app.use(errorHandler);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
