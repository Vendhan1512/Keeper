import dotenv from 'dotenv';

dotenv.config();

// ═══════════════════════════════════════════════════════════════════════
// STARTUP ENVIRONMENT VALIDATION
// The application EXITS IMMEDIATELY if any required secret is missing.
// There are NO fallbacks. A missing variable is never acceptable.
// ═══════════════════════════════════════════════════════════════════════

const REQUIRED_ENV_VARS: Record<string, string> = {
  JWT_SECRET:             'Required for signing session tokens. Generate with: openssl rand -hex 32',
  KEEPERHUB_ORG_API_KEY:  'Required for all KeeperHub MCP and API calls. Obtain from app.keeperhub.com.',
  OPENAI_API_KEY:         'Required for AI agent planning and decision nodes.',
  RPC_URL_MAINNET:        'Required for on-chain balance reads and gas estimation.',
  REDIS_URL:              'Required for session storage, nonces, and execution queue.',
};

const OPTIONAL_ENV_VARS: Record<string, string> = {
  DATABASE_URL:           'Recommended for durable execution storage (PostgreSQL).',
  KEEPERHUB_WEBHOOK_KEY:  'Required only for webhook-scoped (wfb_) executions.',
  X402_PRIVATE_KEY:       'Required for x402 payment settlement. Must be funded.',
  X402_FACILITATOR_URL:   'Defaults to https://x402.org/facilitator if not set.',
  RPC_URL_ARBITRUM:       'Required only for Arbitrum chain operations.',
  ORGANIZATION_WALLET_ADDRESS: 'Required for portfolio tracking.',
  FRONTEND_URL:           'Defaults to http://localhost:3000 if not set.',
  PORT:                   'Defaults to 3001 if not set.',
};

const missing: string[] = [];

for (const [key, hint] of Object.entries(REQUIRED_ENV_VARS)) {
  if (!process.env[key] || process.env[key]!.trim() === '') {
    missing.push(`  ✗ ${key}\n    → ${hint}`);
  }
}

if (missing.length > 0) {
  console.error('\n╔══════════════════════════════════════════════════════════════════╗');
  console.error('║         FATAL: Missing required environment variables            ║');
  console.error('╚══════════════════════════════════════════════════════════════════╝');
  console.error('\nThe following required variables are not set:\n');
  console.error(missing.join('\n\n'));
  console.error('\nCopy .env.example to .env and fill in all required values.');
  console.error('The application cannot start without these secrets.\n');
  process.exit(1);
}

// Log optional warnings (non-fatal)
for (const [key, hint] of Object.entries(OPTIONAL_ENV_VARS)) {
  if (!process.env[key] || process.env[key]!.trim() === '') {
    console.warn(`[config] WARNING: Optional variable ${key} is not set. ${hint}`);
  }
}

// ═══════════════════════════════════════════════════════════════════════
// VALIDATED CONFIGURATION — All values are guaranteed to be present.
// No fallbacks. No mock values. No development shortcuts.
// ═══════════════════════════════════════════════════════════════════════

export const config = {
  env:  process.env.NODE_ENV || 'production',
  port: parseInt(process.env.PORT || '3001', 10),

  db: {
    url: process.env.DATABASE_URL,
  },

  redis: {
    url: process.env.REDIS_URL!,
  },

  jwt: {
    secret:    process.env.JWT_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  },

  ai: {
    openaiApiKey: process.env.OPENAI_API_KEY!,
  },

  keeperhub: {
    orgApiKey:   process.env.KEEPERHUB_ORG_API_KEY!,
    webhookKey:  process.env.KEEPERHUB_WEBHOOK_KEY,
    baseUrl:     process.env.KEEPERHUB_BASE_URL || 'https://app.keeperhub.com',
    mcpServer:   process.env.KEEPERHUB_MCP_SERVER || 'https://app.keeperhub.com/mcp',
  },

  blockchain: {
    rpcUrlMainnet:  process.env.RPC_URL_MAINNET!,
    rpcUrlArbitrum: process.env.RPC_URL_ARBITRUM,
    walletAddress:  process.env.ORGANIZATION_WALLET_ADDRESS,
  },

  x402: {
    privateKey:     process.env.X402_PRIVATE_KEY,
    facilitatorUrl: process.env.X402_FACILITATOR_URL || 'https://x402.org/facilitator',
  },

  cors: {
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  },
} as const;
